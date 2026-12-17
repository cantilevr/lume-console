import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccount, useReloadAccount } from "@/features/account/api/use-account";
import { claimAddressSchema, useClaimAddress } from "@/features/account/api/use-claim-address";
import {
  AddressField,
  addressPrefix,
  sharedLinkOf,
} from "@/features/account/components/address-field";
import type { Account } from "@/features/account/model/account";
import type { HomeModule } from "@/features/account/model/home-module";
import { useAccess } from "@/platform/access/use-access";
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
import { LumeForm } from "@/platform/forms/lume-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { ConfirmDialog } from "@/ui/confirm-dialog";
import { DescriptionItem, DescriptionList } from "@/ui/description-list";
import { Page } from "@/ui/page";
import { PageHeader } from "@/ui/page-header";

type Props = {
  accountId: string;
};

type PageProps = Props & {
  modules: HomeModule[];
};

export function SharedLinkPage({ accountId, modules }: PageProps) {
  const { t } = useTranslation("account");
  const { can } = useAccess();
  const canClaim = can("account:address:claim");

  return (
    <Page>
      <PageHeader title={t("sharedLink")} description={t("sharedLinkHint")} />
      {canClaim ? <AddressForm accountId={accountId} /> : <AddressValue accountId={accountId} />}
      <LinkLines accountId={accountId} modules={modules} asValue={!canClaim} />
    </Page>
  );
}

function AddressForm({ accountId }: Props) {
  const { t } = useTranslation("account");
  const account = useAccount(accountId);
  const claim = useClaimAddress(accountId);
  const reload = useReloadAccount(accountId);
  const form = useLumeForm({
    schema: claimAddressSchema,
    defaults: addressOf(account),
    action: claim,
    edits: {
      valuesOf: addressOf,
      loadLatest: async () => addressOf(await reload()),
      sends: "whole",
    },
  });
  const [isAsking, setIsAsking] = useState(false);
  const [oldLink, setOldLink] = useState("");
  const showsSpinner = useDelayedPending(form.isSaving);
  const saved = account.address;

  async function askBeforeChanging(event: React.SubmitEvent<HTMLFormElement>) {
    if (saved === null || !form.isChanged) {
      void form.submit(event);
      return;
    }
    event.preventDefault();
    if (!(await form.methods.trigger())) {
      void form.submit();
      return;
    }
    setOldLink(`${addressPrefix}${saved}`);
    setIsAsking(true);
  }

  async function change() {
    await form.submit();
    setIsAsking(false);
  }

  return (
    <>
      <LumeForm form={form} onSubmit={(event) => void askBeforeChanging(event)}>
        <AddressField form={form} hasAddress={saved !== null} />
        <FormAlert failure={form.failure} />
        <FormActions form={form} />
      </LumeForm>
      <ConfirmDialog
        isOpen={isAsking}
        title={t("changeAddressTitle")}
        description={t("changeAddressBody", { oldLink })}
        confirm={t("changeAddress")}
        cancel={t("cancel")}
        onConfirm={() => void change()}
        onCancel={() => setIsAsking(false)}
        isPending={form.isSaving}
        showsSpinner={showsSpinner}
        isDestructive={false}
        focusOnClose={form.focusFirstError}
      />
    </>
  );
}

function AddressValue({ accountId }: Props) {
  const { t } = useTranslation("account");
  const { address } = useAccount(accountId);

  return (
    <DescriptionList>
      <DescriptionItem term={t("address")} isPlaceholder={address === null}>
        {address ?? t("notSet")}
      </DescriptionItem>
    </DescriptionList>
  );
}

type LinkLinesProps = PageProps & {
  asValue: boolean;
};

// Each product's line, for the modules you have, once the account has an address.
function LinkLines({ accountId, modules, asValue }: LinkLinesProps) {
  const { address, whatsapp } = useAccount(accountId);
  const { hasModule } = useAccess();
  if (address === null) return null;
  const link = sharedLinkOf(address);

  return modules.map(({ product, linkLine: LinkLine }) =>
    LinkLine && hasModule(product) ? (
      <LinkLine key={product} link={link} hasWhatsapp={whatsapp !== null} asValue={asValue} />
    ) : null,
  );
}

function addressOf(account: Account) {
  return { address: account.address ?? "" };
}
