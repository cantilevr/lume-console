import { Link, useNavigate } from "@tanstack/react-router";
import { Plus, Search, Wine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import { hasFilters, useWines } from "@/features/cellar/api/use-wines";
import { SharedLinkLine } from "@/features/cellar/components/shared-link-line";
import { WineFilters, WineFiltersSkeleton } from "@/features/cellar/components/wine-filters";
import { WineTable } from "@/features/cellar/components/wine-table";
import type { WineFilterValues } from "@/features/cellar/model/wine";
import { useAccess } from "@/platform/access/use-access";
import { isApiFailure } from "@/platform/api/failures";
import { Reference } from "@/platform/errors/reference";
import { referenceOf } from "@/platform/errors/reference-of";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { DataTableSkeleton } from "@/ui/data-table";
import { FailureAlert } from "@/ui/failure-alert";
import { NoticeAlert } from "@/ui/notice-alert";
import { Page } from "@/ui/page";
import { PageHeader, PageHeaderSkeleton } from "@/ui/page-header";
import { PageMessage } from "@/ui/page-message";
import { PagedList } from "@/ui/paged-list";

type Props = {
  accountId: string;
  filters: WineFilterValues;
};

export function WinesPage({ accountId, filters }: Props) {
  const { t } = useTranslation("cellar");
  const navigate = useNavigate();
  const wines = useWines(accountId, filters);
  const showsSkeleton = useDelayedPending(wines.isChanging);
  const hasNone = wines.wines.length === 0 && !hasFilters(filters) && !wines.isChanging;
  const { can } = useAccess();
  const canAdd = can("cellar:wines:add");

  return (
    <Page>
      <PageHeader
        title={t("wines")}
        description={<SharedLinkLine accountId={accountId} />}
        actions={canAdd && <AddWine accountId={accountId} />}
      />
      <NoWhatsapp accountId={accountId} />
      {!hasNone && (
        <WineFilters
          accountId={accountId}
          filters={filters}
          onFiltersChange={(changed) =>
            void navigate({
              to: "/accounts/$accountId/cellar/wines",
              params: { accountId },
              search: (current) => ({ ...current, ...changed }),
            })
          }
          onClear={() =>
            void navigate({ to: "/accounts/$accountId/cellar/wines", params: { accountId } })
          }
        />
      )}
      {showsSkeleton && <DataTableSkeleton columns={6} hasMedia />}
      {!showsSkeleton && hasNone && <NoWinesYet accountId={accountId} canAdd={canAdd} />}
      {!showsSkeleton && wines.hasList && !hasNone && wines.wines.length === 0 && (
        <NoMatch accountId={accountId} />
      )}
      {!showsSkeleton && wines.wines.length > 0 && (
        <PagedList
          count={t("wineCount", { count: wines.total })}
          failure={wines.loadMoreFailure && <LoadMoreFailed error={wines.loadMoreFailure} />}
          more={
            wines.hasMore && (
              <LoadMore isLoading={wines.isLoadingMore} onLoadMore={wines.loadMore} />
            )
          }
        >
          <WineTable accountId={accountId} wines={wines.wines} />
        </PagedList>
      )}
    </Page>
  );
}

type AddWineProps = {
  accountId: string;
};

function AddWine({ accountId }: AddWineProps) {
  const { t } = useTranslation("cellar");
  return (
    <Button asChild>
      <Link to="/accounts/$accountId/cellar/wines/new" params={{ accountId }}>
        <Plus data-icon="inline-start" />
        {t("addWine")}
      </Link>
    </Button>
  );
}

type NoWhatsappProps = {
  accountId: string;
};

// Without a WhatsApp contact, buyers can't reach the seller: the way to add one, for whoever may.
function NoWhatsapp({ accountId }: NoWhatsappProps) {
  const { t } = useTranslation("cellar");
  const { whatsapp } = useAccount(accountId);
  const { can } = useAccess();
  if (whatsapp !== null) return null;
  return (
    <NoticeAlert
      message={t("noWhatsappContact")}
      link={
        can("account:details:change") && (
          <Link to="/accounts/$accountId/settings/details" params={{ accountId }}>
            {t("addWhatsapp")}
          </Link>
        )
      }
    />
  );
}

type NoWinesYetProps = {
  accountId: string;
  canAdd: boolean;
};

function NoWinesYet({ accountId, canAdd }: NoWinesYetProps) {
  const { t } = useTranslation("cellar");
  return (
    <PageMessage
      icon={<Wine />}
      title={t("noWinesTitle")}
      description={t("noWinesBodyEarly")}
      action={canAdd && <AddWine accountId={accountId} />}
    />
  );
}

type NoMatchProps = {
  accountId: string;
};

function NoMatch({ accountId }: NoMatchProps) {
  const { t } = useTranslation("cellar");
  return (
    <PageMessage
      icon={<Search />}
      title={t("noMatch")}
      action={
        <Button variant="outline" asChild>
          <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }} search={{}}>
            {t("clearFilters")}
          </Link>
        </Button>
      }
    />
  );
}

type LoadMoreProps = {
  isLoading: boolean;
  onLoadMore: () => void;
};

function LoadMore({ isLoading, onLoadMore }: LoadMoreProps) {
  const { t } = useTranslation("cellar");
  const showsSpinner = useDelayedPending(isLoading);
  return (
    <Button
      variant="outline"
      onClick={onLoadMore}
      isPending={isLoading}
      showsSpinner={showsSpinner}
    >
      {t("loadMore")}
    </Button>
  );
}

type LoadMoreFailedProps = {
  error: Error;
};

function LoadMoreFailed({ error }: LoadMoreFailedProps) {
  const { t } = useTranslation("cellar");
  const reference = isApiFailure(error) ? referenceOf(error) : null;
  return (
    <FailureAlert
      message={t("loadMoreFailed")}
      footer={reference && <Reference traceId={reference} align="start" />}
    />
  );
}

export function WinesSkeleton() {
  return (
    <Page>
      <PageHeaderSkeleton line="control" />
      <WineFiltersSkeleton />
      <DataTableSkeleton columns={6} hasMedia />
    </Page>
  );
}
