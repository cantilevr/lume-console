import { Link, useMatches } from "@tanstack/react-router";
import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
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
            <BreadcrumbItem>{t(place.section)}</BreadcrumbItem>
          </Fragment>
        )}
        {place && (
          <Fragment>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t(place.page)}</BreadcrumbPage>
            </BreadcrumbItem>
          </Fragment>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
