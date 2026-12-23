import { Link, useMatches, useParams } from "@tanstack/react-router";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import { useWineTitle } from "@/features/cellar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/ui/breadcrumb";

type Props = {
  accountId: string;
};

export function TopBar({ accountId }: Props) {
  const { t } = useTranslation("shell");
  const { t: tPlatform } = useTranslation("platform");
  const sections = { settings: t("settings"), cellar: tPlatform("cellar") };
  const account = useAccount(accountId);
  const place = useMatches({
    select: (matches) => matches.findLast((match) => match.staticData.place)?.staticData.place,
  });

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/accounts/$accountId" params={{ accountId }}>
              {account.name}
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {place?.section && (
          <Fragment>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              {place.page ? (
                sections[place.section]
              ) : (
                <BreadcrumbPage>{sections[place.section]}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        )}
        {place && "parent" in place && (
          <Fragment>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }}>
                  {t(place.parent)}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
          </Fragment>
        )}
        {place?.page && (
          <Fragment>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {place.page === "wine" ? <WineCrumb accountId={accountId} /> : t(place.page)}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </Fragment>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

function WineCrumb({ accountId }: Props) {
  const { wineId } = useParams({ from: "/_signedIn/accounts/$accountId/cellar/wines/$wineId" });
  return useWineTitle(accountId, wineId);
}
