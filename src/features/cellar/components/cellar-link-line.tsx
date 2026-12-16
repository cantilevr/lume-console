import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAccess } from "@/platform/access/use-access";
import { LinkRow } from "@/ui/link-row";

type Props = {
  link: string;
  hasWhatsapp: boolean;
  asValue: boolean;
};

// Cellar's line on Shared link: the account's link, with Copy and Open unless it's a value, and,
// without a WhatsApp contact, why buyers can't contact the seller yet.
export function CellarLinkLine({ link, hasWhatsapp, asValue }: Props) {
  const { t } = useTranslation("cellar");
  const { accountId } = useParams({ from: "/_signedIn/accounts/$accountId/settings/shared-link" });
  const { can } = useAccess();

  return (
    <LinkRow
      name={t("cellar", { ns: "platform" })}
      href={link}
      actions={asValue ? undefined : { copy: t("copy"), copied: t("copied"), open: t("open") }}
      notice={
        hasWhatsapp
          ? undefined
          : {
              message: t("noWhatsappLinkEarly"),
              action: can("account:details:change") && (
                <Link to="/accounts/$accountId/settings/details" params={{ accountId }}>
                  {t("addWhatsapp")}
                </Link>
              ),
            }
      }
    />
  );
}
