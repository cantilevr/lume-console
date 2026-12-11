import { useTranslation } from "react-i18next";
import { FieldDescription, FieldLegend, FieldSet } from "@/ui/field";

export function SheetField() {
  const { t } = useTranslation("cellar");

  return (
    <FieldSet>
      <FieldLegend>{t("sheet")}</FieldLegend>
      <FieldDescription>{t("notSet")}</FieldDescription>
    </FieldSet>
  );
}
