import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import { useSuggestions } from "@/features/cellar/api/use-suggestions";
import type { SuggestField } from "@/features/cellar/model/suggestion";
import type { NewWine, WineChange } from "@/features/cellar/model/wine";
import { useAccess } from "@/platform/access/use-access";
import { FormAlert } from "@/platform/errors/form-alert";
import { ComboboxField } from "@/platform/forms/combobox-field";
import { FormActions } from "@/platform/forms/form-actions";
import { FormatsField, type Size } from "@/platform/forms/formats-field";
import { LumeForm } from "@/platform/forms/lume-form";
import { NumberField } from "@/platform/forms/number-field";
import { TagsField } from "@/platform/forms/tags-field";
import { TranslatedField } from "@/platform/forms/translated-field";
import type { LinkFor, LumeFormState } from "@/platform/forms/use-lume-form";

export const newFormat = { volumeMl: 750, units: 1 };

export function linkToDuplicate(accountId: string, text: string): LinkFor {
  return ({ code, params }) =>
    code === "cellar.wine.duplicate" && (
      <Link
        to="/accounts/$accountId/cellar/wines/$wineId"
        params={{ accountId, wineId: params.wine as string }}
      >
        {text}
      </Link>
    );
}

type Props = {
  accountId: string;
  form: LumeFormState<NewWine> | LumeFormState<WineChange>;
  maxima: { grapes: number; formats: number };
  cancel?: React.ReactNode;
};

export function WineForm({ accountId, form: either, maxima, cancel }: Props) {
  // A change holds every field a new wine does; its version and its formats' ids have no field.
  const form = either as LumeFormState<NewWine>;
  const { t } = useTranslation("cellar");
  const { languages } = useAccount(accountId);
  const producer = useFieldSuggestions(accountId, "producer");
  const region = useFieldSuggestions(accountId, "region");
  const grape = useFieldSuggestions(accountId, "grape");
  const sizes: Size[] = [
    { label: t("size375"), volumeMl: 375, units: 1 },
    { label: t("size500"), volumeMl: 500, units: 1 },
    { label: t("size750"), volumeMl: 750, units: 1 },
    { label: t("sizeMagnum"), volumeMl: 1500, units: 1 },
    { label: t("sizeCase6"), volumeMl: 750, units: 6 },
    { label: t("sizeCase12"), volumeMl: 750, units: 12 },
  ];

  return (
    <LumeForm form={form}>
      <ComboboxField form={form} name="producer" label={t("producer")} {...producer} />
      <TranslatedField form={form} name="name" label={t("name")} languages={languages} />
      <ComboboxField form={form} name="region" label={t("region")} {...region} />
      <TagsField
        form={form}
        name="grapes"
        label={t("grapes")}
        description={t("grapesHint")}
        duplicateText={t("cellar.grapes.duplicate")}
        max={maxima.grapes}
        maxText={t("cellar.grapes.too_many", { max: maxima.grapes })}
        {...grape}
      />
      <NumberField
        form={form}
        name="vintage"
        label={t("vintage")}
        description={t("vintageHint")}
        decimals={0}
        invalidText={t("cellar.vintage.invalid")}
      />
      <NumberField
        form={form}
        name="alcohol"
        label={t("alcohol")}
        decimals={1}
        suffix="%"
        invalidText={t("alcoholDecimals")}
      />
      <TranslatedField
        form={form}
        name="notes"
        label={t("notes")}
        languages={languages}
        isMultiline
      />
      <FormatsField
        form={form}
        name="offers"
        sizes={sizes}
        max={maxima.formats}
        languages={languages}
        text={{
          legend: t("formats"),
          hint: t("priceHint"),
          size: t("size"),
          other: t("sizeOther"),
          choose: t("sizeChoose"),
          sizeRequired: t("sizeRequired"),
          millilitres: t("millilitres"),
          units: t("units"),
          price: t("priceEuros"),
          label: t("label"),
          labelHint: t("labelHint"),
          add: t("addFormat"),
          remove: t("removeFormat"),
          max: t("listing.offers.too_many", { ns: "listing", max: maxima.formats }),
          priceRequired: t("priceRequired"),
          priceInvalid: t("priceDecimals"),
          millilitresInvalid: t("listing.quantity.invalid", { ns: "listing" }),
          unitsInvalid: t("listing.offer.units_invalid", { ns: "listing" }),
        }}
      />
      <FormAlert failure={form.failure} />
      <FormActions form={form} cancel={cancel} />
    </LumeForm>
  );
}

function useFieldSuggestions(accountId: string, field: SuggestField) {
  const { can } = useAccess();
  const [typed, setTyped] = useState("");
  const suggestions = useSuggestions(accountId, field, can("cellar:wines:list") ? typed : "");
  return { suggestions, onTyped: setTyped };
}
