import { Link, useMatchRoute } from "@tanstack/react-router";
import { Home, Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ShellNavLink, ShellNavSection, ShellNavSubLink } from "@/ui/app-shell";

type Props = {
  accountId: string;
};

export function ShellNav({ accountId }: Props) {
  const { t } = useTranslation("shell");
  const matchRoute = useMatchRoute();
  const params = { accountId };
  return (
    <>
      <ShellNavLink
        icon={<Home />}
        label={t("home")}
        isActive={Boolean(matchRoute({ to: "/accounts/$accountId", params }))}
        link={<Link to="/accounts/$accountId" params={params} />}
      />
      <ShellNavSection icon={<Settings />} label={t("settings")}>
        <ShellNavSubLink
          label={t("details")}
          isActive={Boolean(matchRoute({ to: "/accounts/$accountId/settings/details", params }))}
          link={<Link to="/accounts/$accountId/settings/details" params={params} />}
        />
      </ShellNavSection>
    </>
  );
}
