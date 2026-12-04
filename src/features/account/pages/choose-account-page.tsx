import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useMyAccounts } from "@/features/account/api/use-my-accounts";
import { AccountLogo } from "@/features/account/components/account-logo";
import { OutsideShellPage } from "@/features/account/components/outside-shell-page";
import { Choice, ChoiceList, ChoicePage, ChoicePageSkeleton } from "@/ui/choice-page";

export function ChooseAccountPage() {
  const { t } = useTranslation("account");
  const { t: tPlatform } = useTranslation("platform");
  const accounts = useMyAccounts();

  return (
    <OutsideShellPage>
      <ChoicePage title={t("chooseAccount")} description={t("chooseAccountHint")}>
        <ChoiceList>
          {accounts.map((account) => (
            <Choice
              key={account.id}
              link={<Link to="/accounts/$accountId" params={{ accountId: account.id }} />}
              media={<AccountLogo account={account} />}
              title={account.name}
              tags={account.products.map((product) => tPlatform(product))}
            />
          ))}
        </ChoiceList>
      </ChoicePage>
    </OutsideShellPage>
  );
}

export function ChooseAccountSkeleton() {
  return (
    <OutsideShellPage>
      <ChoicePageSkeleton />
    </OutsideShellPage>
  );
}
