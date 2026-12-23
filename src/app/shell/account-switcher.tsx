import { Link, useNavigate } from "@tanstack/react-router";
import { List } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AccountLogo, useAccount, useMyAccounts } from "@/features/account";
import {
  DropdownMenu,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import {
  ShellIdentity,
  ShellIdentityButton,
  ShellMenuContent,
  ShellMenuHeading,
  ShellMenuLink,
} from "@/ui/shell-menu";

type Props = {
  accountId: string;
};

export function AccountSwitcher({ accountId }: Props) {
  const { t } = useTranslation("shell");
  const { t: tPlatform } = useTranslation("platform");
  const account = useAccount(accountId);
  const accounts = useMyAccounts();
  const navigate = useNavigate();
  const identity = {
    media: <AccountLogo account={account} size="md" />,
    name: account.name,
    detail: account.products.map((product) => tPlatform(product)).join(", ") || undefined,
  };

  if (accounts.length < 2) return <ShellIdentity {...identity} />;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ShellIdentityButton {...identity} opensMenu />
      </DropdownMenuTrigger>
      <ShellMenuContent align="start">
        <ShellMenuHeading>{t("yourAccounts")}</ShellMenuHeading>
        <DropdownMenuRadioGroup value={accountId}>
          {accounts.map((each) => (
            <DropdownMenuRadioItem
              key={each.id}
              value={each.id}
              onSelect={() =>
                void navigate({ to: "/accounts/$accountId", params: { accountId: each.id } })
              }
            >
              <AccountLogo account={each} size="sm" />
              {each.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <ShellMenuLink icon={<List />} label={t("allAccounts")} link={<Link to="/accounts" />} />
      </ShellMenuContent>
    </DropdownMenu>
  );
}
