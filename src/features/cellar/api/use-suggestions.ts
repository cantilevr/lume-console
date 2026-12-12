import { getSuggestQueryKey, suggest, type SuggestField } from "@cantilevr/lume-api-client";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export type SuggestionField = SuggestField;

export const suggestAfterMs = 250;

const shortestPrefix = 2;

const none: string[] = [];

function useSettled(text: string) {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), suggestAfterMs);
    return () => clearTimeout(timer);
  }, [text]);
  return settled;
}

export function suggestionsQuery(accountId: string, field: SuggestionField, prefix: string) {
  const params = { field, prefix };
  return queryOptions({
    queryKey: getSuggestQueryKey(accountId, params),
    queryFn: ({ signal }) => suggest(accountId, params, { signal }),
  });
}

export function useSuggestions(accountId: string, field: SuggestionField, typed: string) {
  const prefix = useSettled(typed.trim());
  const isLongEnough = prefix.length >= shortestPrefix;
  const query = useQuery({
    ...suggestionsQuery(accountId, field, prefix),
    enabled: isLongEnough,
    placeholderData: keepPreviousData,
    retryOnMount: false,
  });
  return isLongEnough && typed.trim().length >= shortestPrefix
    ? (query.data?.values ?? none)
    : none;
}
