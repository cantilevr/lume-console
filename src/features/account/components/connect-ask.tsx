import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Account } from "@/features/account/model/account";
import { type Authorization, vouchingHost, YourLanguageLinks } from "@/features/identity";
import { useFocusOnMount } from "@/platform/document/use-focus-on-mount";
import { Button } from "@/ui/button";
import { CardPage } from "@/ui/card-page";
import { Consent, ConsentActions, ConsentLine, ConsentQuestion } from "@/ui/consent";
import { Field, FieldLabel } from "@/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";

type Props = {
  authorization: Authorization;
  accounts: Account[];
  startsOn: string;
};

export function ConnectAsk({ authorization, accounts, startsOn }: Props) {
  const { t } = useTranslation("account");
  const titleRef = useFocusOnMount<HTMLHeadingElement>();
  const [accountId, setAccountId] = useState(startsOn);
  const account = accounts.find((each) => each.id === accountId);
  const host = vouchingHost(authorization);

  return (
    <CardPage
      media={host ? <ShieldCheck /> : <ShieldAlert />}
      isMediaMuted={!host}
      title={authorization.clientName}
      titleRef={titleRef}
      description={host ?? t("connectUnverified")}
      smallPrint={<YourLanguageLinks />}
    >
      <Consent>
        <ConsentQuestion>
          {t("connectAsk", { client: authorization.clientName, account: account?.name })}
        </ConsentQuestion>
        {accounts.length > 1 && (
          <Field>
            <FieldLabel htmlFor="connect-account">{t("connectAccount")}</FieldLabel>
            <Select value={accountId} onValueChange={setAccountId}>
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
        <ConsentActions>
          <Button variant="outline">{t("cancel")}</Button>
          <Button>{t("allow")}</Button>
        </ConsentActions>
      </Consent>
    </CardPage>
  );
}
