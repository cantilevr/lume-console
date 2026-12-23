import { MutationCache, QueryCache, QueryClient, type QueryMeta } from "@tanstack/react-query";
import { reloadAccessOn403 } from "./access-changed";
import { endSessionOn401, keepYouWhileOpen } from "./session";
import { reportToSentry } from "@/platform/errors/sentry";

export const STALE_TIME = 30_000;

type Handlers = {
  onSessionEnded: (signInHref: string) => void;
  onAccessChanged: (changed: boolean) => void;
};

export function makeQueryClient({ onSessionEnded, onAccessChanged }: Handlers) {
  const onError = (error: unknown, query?: { meta?: QueryMeta }) => {
    reportToSentry(error);
    endSessionOn401(error, queryClient, onSessionEnded, query?.meta);
    reloadAccessOn403(error, queryClient, onAccessChanged, query);
  };

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (error, query) => onError(error, query) }),
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => onError(error, mutation),
    }),
    defaultOptions: {
      queries: { staleTime: STALE_TIME, refetchOnWindowFocus: true, retry: false },
      mutations: { retry: false },
    },
  });

  keepYouWhileOpen(queryClient);
  return queryClient;
}
