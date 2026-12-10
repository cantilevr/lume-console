import { useTranslation } from "react-i18next";
import { useAccount } from "@/features/account";
import type { NewWine } from "@/features/cellar/api/use-add-wine";
import { FormAlert } from "@/platform/errors/form-alert";
import { ComboboxField } from "@/platform/forms/combobox-field";
import { FormActions } from "@/platform/forms/form-actions";
import { LumeForm } from "@/platform/forms/lume-form";
import { NumberField } from "@/platform/forms/number-field";
import { TagsField } from "@/platform/forms/tags-field";
import { TranslatedField } from "@/platform/forms/translated-field";
import type { LumeFormState } from "@/platform/forms/use-lume-form";

const maxGrapes = 10;

type Props = {
  accountId: string;
  form: LumeFormState<NewWine>;
  cancel?: React.ReactNode;
};

export function WineForm({ accountId, form, cancel }: Props) {
  const { t } = useTranslation("cellar");
  const { languages } = useAccount(accountId);

  return (
    <LumeForm form={form}>
      <ComboboxField form={form} name="producer" label={t("producer")} />
      <TranslatedField form={form} name="name" label={t("name")} languages={languages} />
      <ComboboxField form={form} name="region" label={t("region")} />
      <TagsField
        form={form}
        name="grapes"
        label={t("grapes")}
        description={t("grapesHint")}
        duplicateText={t("cellar.grapes.duplicate")}
        max={maxGrapes}
        maxText={t("cellar.grapes.too_many", { max: maxGrapes })}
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
      <FormAlert failure={form.failure} />
      <FormActions form={form} cancel={cancel} />
    </LumeForm>
  );
}
