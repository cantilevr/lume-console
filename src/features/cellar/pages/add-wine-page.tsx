import { Link, useNavigate } from "@tanstack/react-router";
import type { DefaultValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import { addWineMaxima, addWineSchema, useAddWine } from "@/features/cellar/api/use-add-wine";
import { wineSavedNow } from "@/features/cellar/components/photo-field";
import { linkToDuplicate, newFormat, WineForm } from "@/features/cellar/components/wine-form";
import type { NewWine } from "@/features/cellar/model/wine";
import { duplicateOffers } from "@/platform/forms/formats-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { Page } from "@/ui/page";
import { PageHeader } from "@/ui/page-header";

const newWine: DefaultValues<NewWine> = {
  producer: null,
  name: null,
  region: null,
  grapes: [],
  vintage: null,
  alcohol: null,
  notes: null,
  offers: [newFormat],
};

type Props = {
  accountId: string;
};

export function AddWinePage({ accountId }: Props) {
  const { t } = useTranslation("cellar");
  const navigate = useNavigate();
  const add = useAddWine(accountId);
  const { languages } = useAccount(accountId);
  const form = useLumeForm({
    schema: addWineSchema,
    defaults: newWine,
    action: add,
    checks: (wine) => duplicateOffers(wine.offers, "offers", languages),
    linkFor: linkToDuplicate(accountId, t("openDuplicate")),
    adds: {
      onAdded: (added) =>
        navigate({
          to: "/accounts/$accountId/cellar/wines/$wineId",
          params: { accountId, wineId: added.id },
          replace: true,
          ignoreBlocker: true,
          state: wineSavedNow(),
        }),
    },
  });

  return (
    <Page>
      <PageHeader title={t("addWine")} />
      <WineForm
        accountId={accountId}
        form={form}
        maxima={addWineMaxima}
        cancel={
          <Link to="/accounts/$accountId/cellar/wines" params={{ accountId }} search={{}}>
            {t("cancel")}
          </Link>
        }
      />
    </Page>
  );
}
