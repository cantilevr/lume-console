import { useTranslation } from "react-i18next";
import { useAccount, useReloadAccount } from "@/features/account/api/use-account";
import {
  changeAccountDetailsSchema,
  useChangeAccountDetails,
} from "@/features/account/api/use-change-account-details";
import { LogoField } from "@/features/account/components/logo-field";
import { formattedWhatsapp } from "@/features/account/components/whatsapp";
import type { Account } from "@/features/account/model/account";
import { useAccess } from "@/platform/access/use-access";
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { DescriptionItem, DescriptionList } from "@/ui/description-list";
import { FormSkeleton } from "@/ui/form-skeleton";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { Separator } from "@/ui/separator";

type Props = {
  accountId: string;
};

export function DetailsPage({ accountId }: Props) {
  const { t } = useTranslation("account");
  const { can } = useAccess();

  return (
    <Page>
      <PageHeader title={t("detailsTitle")} description={t("detailsHint")} />
      {can("account:details:change") ? (
        <DetailsForm accountId={accountId} />
      ) : (
        <>
          <LogoField accountId={accountId} />
          <Separator />
          <DetailsValues accountId={accountId} />
        </>
      )}
    </Page>
  );
}

export function DetailsSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton line="text" />
      <FormSkeleton fields={2} hasImage />
    </Page>
  );
}

function DetailsForm({ accountId }: Props) {
  const { t } = useTranslation("account");
  const account = useAccount(accountId);
  const change = useChangeAccountDetails(accountId);
  const reload = useReloadAccount(accountId);
  const form = useLumeForm({
    schema: changeAccountDetailsSchema,
    defaults: detailsOf(account),
    action: change,
    edits: { valuesOf: detailsOf, loadLatest: async () => detailsOf(await reload()) },
  });

  return (
    <>
      <LogoField
        accountId={accountId}
        onChanged={(sent, changed) => form.takeVersion(sent, changed.version)}
      />
      <Separator />
      <LumeForm form={form}>
        <TextField form={form} name="name" label={t("name")} autoComplete="organization" />
        <TextField
          form={form}
          name="whatsapp"
          type="tel"
          autoComplete="tel"
          label={t("whatsapp")}
          description={t("whatsappHint")}
          placeholder="+351 912 345 678"
        />
        <FormAlert failure={form.failure} />
        <FormActions form={form} />
      </LumeForm>
    </>
  );
}

function DetailsValues({ accountId }: Props) {
  const { t } = useTranslation("account");
  const { name, whatsapp } = useAccount(accountId);

  return (
    <DescriptionList>
      <DescriptionItem term={t("name")}>{name}</DescriptionItem>
      <DescriptionItem term={t("whatsapp")} isPlaceholder={whatsapp === null}>
        {whatsapp === null ? t("notSet") : formattedWhatsapp(whatsapp)}
      </DescriptionItem>
    </DescriptionList>
  );
}

function detailsOf(account: Account) {
  return {
    name: account.name,
    whatsapp: account.whatsapp && formattedWhatsapp(account.whatsapp),
    version: account.version,
  };
}
