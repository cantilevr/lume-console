import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type ConnectAnswer, ConnectAnswerButton } from "./connect-answer-button";
import type { Account } from "@/features/account/model/account";
import { type Authorization, vouchingHost, YourLanguageLinks } from "@/features/identity";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { type Failure, FormAlert } from "@/platform/errors/form-alert";
import { CardPage } from "@/ui/card-page";
import { Consent, ConsentLine, ConsentQuestion } from "@/ui/consent";
import { Field, FieldLabel } from "@/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";

type Props = {
  authorization: Authorization;
  accounts: Account[];
  startsOn: string;
  sending: ConnectAnswer | null;
  failure: Failure | null;
  onAllow: (accountId: string) => void;
  onCancel: () => void;
};

export function ConnectAsk({
  authorization,
  accounts,
  startsOn,
  sending,
  failure,
  onAllow,
  onCancel,
}: Props) {
  const { t } = useTranslation("account");
  const titleRef = useFocusOnMount<HTMLHeadingElement>();
  const [accountId, setAccountId] = useState(startsOn);
  const account =
    accounts.find((each) => each.id === accountId) ??
    accounts.find((each) => each.id === startsOn) ??
    accounts[0];
  const host = vouchingHost(authorization);

  return (
    <CardPage
      media={host ? <ShieldCheck /> : <ShieldAlert />}
      isMediaMuted={!host}
      title={authorization.clientName}
      titleRef={titleRef}
      description={host ?? t("connectUnverified")}
      smallPrint={<YourLanguageLinks />}
      footer={
        <>
          <ConnectAnswerButton
            answer="cancel"
            sending={sending}
            variant="outline"
            onClick={onCancel}
          >
            {t("cancel")}
          </ConnectAnswerButton>
          <ConnectAnswerButton answer="allow" sending={sending} onClick={() => onAllow(account.id)}>
            {t("allow")}
          </ConnectAnswerButton>
        </>
      }
    >
      <Consent>
        <ConsentQuestion>
          {t("connectAsk", { client: authorization.clientName, account: account.name })}
        </ConsentQuestion>
        {accounts.length > 1 && (
          <Field>
            <FieldLabel htmlFor="connect-account">{t("connectAccount")}</FieldLabel>
            <Select value={account.id} onValueChange={setAccountId}>
              <SelectTrigger id="connect-account">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((each) => (
                  <SelectItem key={each.id} value={each.id}>
                    {each.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <ConsentLine>{t("connectWhat")}</ConsentLine>
        <ConsentLine>{t("connectReturnsTo", { host: authorization.redirectHost })}</ConsentLine>
        <FormAlert failure={failure} />
      </Consent>
    </CardPage>
  );
}
