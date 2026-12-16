import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { sharedLinkOf, useAccount } from "@/features/account";
import { useAccess } from "@/platform/access/use-access";
import { CopyableLink } from "@/ui/copyable-link";
import { TextLink } from "@/ui/text-link";

type Props = {
  accountId: string;
};

// The account's shared link, with Copy and Open; without an address, the way to set one, or, for
// someone who may not, that there's none yet.
export function SharedLinkLine({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const { address } = useAccount(accountId);
  const { can } = useAccess();

  if (address !== null)
    return (
      <CopyableLink
        href={sharedLinkOf(address)}
        copy={t("copy")}
        copied={t("copied")}
        open={t("open")}
      />
    );
  if (!can("account:address:claim")) return t("sharedLinkNoneReadOnly");
  return (
    <TextLink>
      <Link to="/accounts/$accountId/settings/shared-link" params={{ accountId }}>
        {t("sharedLinkNone")}
      </Link>
    </TextLink>
  );
}
