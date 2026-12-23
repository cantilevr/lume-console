import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccount, useReloadAccount } from "@/features/account/api/use-account";
import {
  changeLanguagesSchema,
  useChangeLanguages,
} from "@/features/account/api/use-change-languages";
import { LanguagesField } from "@/features/account/components/languages-field";
import type { Account } from "@/features/account/model/account";
import type { HomeModule, NamedOnlyIn } from "@/features/account/model/home-module";
import { useAccess } from "@/platform/access/use-access";
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
import { LumeForm } from "@/platform/forms/lume-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import type { Language } from "@/platform/i18n/language";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { DescriptionItem, DescriptionList } from "@/ui/description-list";
import { Page } from "@/ui/page";
import { PageHeader } from "@/ui/page-header";

type Props = {
  accountId: string;
  modules: HomeModule[];
};

type Counted = {
  product: HomeModule["product"];
  Sentence: NamedOnlyIn["Sentence"];
  count: number | null;
};

export function LanguagesPage({ accountId, modules }: Props) {
  const { t } = useTranslation("account");
  const { can } = useAccess();

  return (
    <Page>
      <PageHeader title={t("languages")} description={t("languagesHint")} />
      {can("account:languages:change") ? (
        <LanguagesForm accountId={accountId} modules={modules} />
      ) : (
        <LanguagesValues accountId={accountId} />
      )}
    </Page>
  );
}

function LanguagesForm({ accountId, modules }: Props) {
  const { t } = useTranslation("account");
  const queryClient = useQueryClient();
  const { hasModule } = useAccess();
  const { t: tPlatform } = useTranslation("platform");
  const account = useAccount(accountId);
  const change = useChangeLanguages(accountId);
  const reload = useReloadAccount(accountId);
  const form = useLumeForm({
    schema: changeLanguagesSchema,
    defaults: languagesOf(account),
    action: change,
    edits: {
      valuesOf: languagesOf,
      loadLatest: async () => languagesOf(await reload()),
      sends: "whole",
    },
  });
  const [isAsking, setIsAsking] = useState(false);
  const [removed, setRemoved] = useState<Language>("en");
  const [counts, setCounts] = useState<Counted[]>([]);
  const showsSpinner = useDelayedPending(form.isSaving);

  async function askBeforeRemoving(event: React.SubmitEvent<HTMLFormElement>) {
    const unticked = removedFrom(account.languages, form.methods.getValues("languages"));
    if (unticked === undefined) {
      void form.submit(event);
      return;
    }

    event.preventDefault();
    setCounts(await form.hold(() => countsOf(unticked)));
    setRemoved(unticked);
    setIsAsking(true);
  }

  function countsOf(language: Language) {
    const asked = modules.flatMap(({ product, namedOnlyIn }) =>
      namedOnlyIn && hasModule(product) ? [{ product, namedOnlyIn }] : [],
    );

    return Promise.all(
      asked.map(async ({ product, namedOnlyIn }) => ({
        product,
        Sentence: namedOnlyIn.Sentence,
        count: await namedOnlyIn.count(queryClient, accountId, language).catch(() => null),
      })),
    );
  }

  async function remove() {
    await form.submit();
    setIsAsking(false);
  }

  const language = tPlatform(removed);

  return (
    <>
      <LumeForm form={form} onSubmit={(event) => void askBeforeRemoving(event)}>
        <LanguagesField form={form} />
        <FormAlert failure={form.failure} />
        <FormActions form={form} />
      </LumeForm>
      <ConfirmDialog
        isOpen={isAsking}
        title={t("removeLanguageTitle", { language })}
        description={t("removeLanguageBody", { language })}
        confirm={t("remove")}
        cancel={t("cancel")}
        onConfirm={() => void remove()}
        onCancel={() => setIsAsking(false)}
        isPending={form.isSaving}
        showsSpinner={showsSpinner}
        focusOnClose={form.focusFirstError}
      >
        {counts.map(({ product, Sentence, count }) => (
          <Sentence key={product} count={count} language={removed} />
        ))}
      </ConfirmDialog>
    </>
  );
}

function LanguagesValues({ accountId }: Pick<Props, "accountId">) {
  const { t } = useTranslation("account");
  const { t: tPlatform } = useTranslation("platform");
  const { languages } = useAccount(accountId);

  return (
    <DescriptionList>
      <DescriptionItem term={t("languages")}>
        {languages.map((language) => tPlatform(language)).join(", ")}
      </DescriptionItem>
    </DescriptionList>
  );
}

function languagesOf(account: Account) {
  return { languages: account.languages, version: account.version };
}

function removedFrom(saved: Language[], ticked: Language[]) {
  return saved.find((language) => !ticked.includes(language));
}
