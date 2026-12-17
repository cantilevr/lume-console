import { Link, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useAccess } from "@/platform/access/use-access";
import { LinkRow } from "@/ui/link-row";

type Props = {
  link: string;
  hasWhatsapp: boolean;
  asValue: boolean;
};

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
