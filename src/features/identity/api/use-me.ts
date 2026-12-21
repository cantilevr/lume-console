import { getGetMeQueryKey, getMe, LumeApiError, type MeResponse } from "@cantilevr/lume-api-client";
import { type QueryClient, queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import type { Me } from "@/features/identity/model/me";
import { isSignedOut } from "@/platform/api/session";
import { setSentryUser } from "@/platform/errors/sentry";
import { changeLanguage } from "@/platform/i18n/language";

export function meQuery() {
  return queryOptions({
    queryKey: getGetMeQueryKey(),
    queryFn: ({ signal }) => getMe({ signal }),
    select: meOf,
  });
}

function meOf({ id, email, name, language }: MeResponse): Me {
  return { id, email, name, language };
}

export function useMe() {
  return useSuspenseQuery(meQuery()).data;
}

export async function isSignedIn(queryClient: QueryClient) {
  try {
    await queryClient.query({ ...meQuery(), staleTime: "static" });
    return true;
  } catch (error) {
    if (error instanceof LumeApiError) return false;
    throw error;
  }
}

export async function loadYouOrSignIn(queryClient: QueryClient, signInHref: string) {
  try {
    const me = await queryClient.query({ ...meQuery(), staleTime: "static" });
    setSentryUser(me.id);
    await changeLanguage(me.language);
  } catch (error) {
    if (isSignedOut(error)) throw redirect({ href: signInHref });
    throw error;
  }
}
