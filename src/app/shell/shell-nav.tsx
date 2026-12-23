import { Link, useMatchRoute } from "@tanstack/react-router";
import { Home, Settings, Wine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccess } from "@/platform/access/use-access";
import { ShellNavLink, ShellNavSection, ShellNavSubLink } from "@/ui/app-shell";

type Props = {
  accountId: string;
};

export function ShellNav({ accountId }: Props) {
  const { t } = useTranslation("shell");
  const { t: tPlatform } = useTranslation("platform");
  const { can, hasModule } = useAccess();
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
      {hasModule("cellar") && (
        <ShellNavSection icon={<Wine />} label={tPlatform("cellar")}>
          <ShellNavSubLink
            label={t("wines")}
            isActive={Boolean(
              matchRoute({ to: "/accounts/$accountId/cellar/wines", params, fuzzy: true }),
            )}
            link={<Link to="/accounts/$accountId/cellar/wines" params={params} />}
          />
        </ShellNavSection>
      )}
      <ShellNavSection icon={<Settings />} label={t("settings")}>
        <ShellNavSubLink
          label={t("details")}
          isActive={Boolean(matchRoute({ to: "/accounts/$accountId/settings/details", params }))}
          link={<Link to="/accounts/$accountId/settings/details" params={params} />}
        />
        <ShellNavSubLink
          label={t("sharedLink")}
          isActive={Boolean(
            matchRoute({ to: "/accounts/$accountId/settings/shared-link", params }),
          )}
          link={<Link to="/accounts/$accountId/settings/shared-link" params={params} />}
        />
        <ShellNavSubLink
          label={t("languages")}
          isActive={Boolean(matchRoute({ to: "/accounts/$accountId/settings/languages", params }))}
          link={<Link to="/accounts/$accountId/settings/languages" params={params} />}
        />
        {can("identity:agents:list") && (
          <ShellNavSubLink
            label={t("agents")}
            isActive={Boolean(matchRoute({ to: "/accounts/$accountId/settings/agents", params }))}
            link={<Link to="/accounts/$accountId/settings/agents" params={params} />}
          />
        )}
      </ShellNavSection>
    </>
  );
}
