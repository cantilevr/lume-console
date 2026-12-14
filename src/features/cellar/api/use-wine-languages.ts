import { LumeApiError } from "@cantilevr/lume-api-client";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import { accountQuery } from "@/platform/access/account-query";
import { textsIn } from "@/platform/forms/translated-field";
import type { Language } from "@/platform/i18n/language";

type Texts = Record<string, string> | null;

type Translated = {
  name?: Texts;
  notes?: Texts;
  offers: { label?: Texts }[];
};

/**
 * A wine's texts in the account's languages: what's sent leaves out a removed language's text,
 * which the API keeps, hidden. A refusal of a language the account no longer has, removed by
 * someone else while the form was open, reloads the account and names the language.
 */
export function useWineLanguages(accountId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation("platform");
  const { languages } = useAccount(accountId);

  function sendable<Wine extends Translated>(wine: Wine): Wine {
    return {
      ...wine,
      name: textsIn(wine.name, languages),
      notes: textsIn(wine.notes, languages),
      offers: wine.offers.map((offer) => ({ ...offer, label: textsIn(offer.label, languages) })),
    };
  }

  async function afterRefusal(error: unknown) {
    if (!isLanguageUnused(error)) return error;
    await queryClient.refetchQueries({ queryKey: accountQuery(accountId).queryKey });
    return withLanguageNamed(error);
  }

  function withLanguageNamed(error: LumeApiError) {
    return new LumeApiError({
      status: error.status,
      code: error.code,
      params: error.params,
      fields: error.fields.map((refusal) =>
        refusal.code === unused
          ? {
              ...refusal,
              params: { ...refusal.params, language: t(refusal.params.language as Language) },
            }
          : refusal,
      ),
      traceId: error.traceId,
      cause: error,
    });
  }

  return { sendable, afterRefusal };
}

const unused = "listing.language.unused";

function isLanguageUnused(error: unknown): error is LumeApiError {
  return error instanceof LumeApiError && error.fields.some((refusal) => refusal.code === unused);
}
