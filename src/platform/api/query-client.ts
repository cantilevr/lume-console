import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { endSessionOn401, keepYouWhileOpen } from "./session";
import { reportToSentry } from "@/platform/errors/sentry";

export function makeQueryClient(onSessionEnded: () => void) {
  const onError = (error: unknown) => {
    reportToSentry(error);
    endSessionOn401(error, queryClient, onSessionEnded);
  };
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: false },
      mutations: { retry: false },
    },
  });
  keepYouWhileOpen(queryClient);
  return queryClient;
}
