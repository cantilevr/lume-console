import { getSuggestQueryKey, suggest } from "@cantilevr/lume-api-client";
import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { SuggestField } from "@/features/cellar/model/suggestion";

export const SUGGEST_AFTER_MS = 250;

const SHORTEST_PREFIX = 2;

const none: string[] = [];

function useSettled(text: string) {
  const [settled, setSettled] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), SUGGEST_AFTER_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return settled;
}

export function suggestionsQuery(accountId: string, field: SuggestField, prefix: string) {
  const params = { field, prefix };
  return queryOptions({
    queryKey: getSuggestQueryKey(accountId, params),
    queryFn: ({ signal }) => suggest(accountId, params, { signal }),
  });
}

function comparable(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
}

export function useSuggestions(accountId: string, field: SuggestField, typed: string) {
  const text = typed.trim();
  const prefix = useSettled(text);
  const query = useQuery({
    ...suggestionsQuery(accountId, field, prefix),
    enabled: prefix.length >= SHORTEST_PREFIX,
    placeholderData: keepPreviousData,
  });

  if (text.length < SHORTEST_PREFIX || !query.data) return none;
  return query.data.values.filter((value) => comparable(value).startsWith(comparable(text)));
}
