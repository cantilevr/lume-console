import { useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AccountSwitcher } from "./account-switcher";
import { PersonMenu } from "./person-menu";
import { ShellNav } from "./shell-nav";
import { TopBar } from "./top-bar";
import { AppShell } from "@/ui/app-shell";

type Props = {
  accountId: string;
  children: React.ReactNode;
};

export function AccountShell({ accountId, children }: Props) {
  const { t } = useTranslation("shell");
  const pathname = useLocation({ select: (location) => location.pathname });

  return (
    <AppShell
      header={<AccountSwitcher accountId={accountId} />}
      nav={<ShellNav accountId={accountId} />}
      footer={<PersonMenu />}
      topBar={<TopBar accountId={accountId} />}
      toggleLabel={t("toggleSidebar")}
      sidebarLabel={t("menu")}
      placeKey={pathname}
    >
      {children}
    </AppShell>
  );
}
