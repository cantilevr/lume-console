import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { addWineSchema, type NewWine, useAddWine } from "@/features/cellar/api/use-add-wine";
import { WineForm } from "@/features/cellar/components/wine-form";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { Page } from "@/ui/page";
import { PageHeader } from "@/ui/page-header";

const newWine: NewWine = {
  producer: null,
  name: null,
  region: null,
  grapes: [],
  vintage: null,
  alcohol: null,
  notes: null,
  offers: [],
};

type Props = {
  accountId: string;
};

export function AddWinePage({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const navigate = useNavigate();
  const add = useAddWine(accountId);
  const form = useLumeForm({
    schema: addWineSchema,
    defaults: newWine,
    action: add,
    adds: {
      onAdded: () =>
        navigate({
          to: "/accounts/$accountId/cellar/wines",
          params: { accountId },
          search: {},
          replace: true,
          ignoreBlocker: true,
        }),
    },
  });

  return (
    <Page>
      <PageHeader title={t("addWine")} />
      <WineForm
        accountId={accountId}
        form={form}
        cancel={
          <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }} search={{}}>
            {t("cancel")}
          </Link>
        }
      />
    </Page>
  );
}
