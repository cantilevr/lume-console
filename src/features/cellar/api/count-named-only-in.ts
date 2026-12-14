import { getCountNamedOnlyInQueryOptions } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import type { Language } from "@/platform/i18n/language";

export async function countNamedOnlyIn(
  queryClient: QueryClient,
  accountId: string,
  language: Language,
) {
  const { total } = await queryClient.query({
    ...getCountNamedOnlyInQueryOptions(accountId, { language }),
    staleTime: 0,
  });
  return total;
}
