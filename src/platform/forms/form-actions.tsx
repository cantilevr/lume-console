import type { FieldValues } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { LumeFormState } from "./use-lume-form";
import { useDelayedPending } from "@/platform/loading/use-delayed-pending";
import { Button } from "@/ui/button";
import { FieldActions } from "@/ui/field-actions";

type Props<Values extends FieldValues> = {
  form: LumeFormState<Values>;
  cancel?: React.ReactNode;
};

export function FormActions<Values extends FieldValues>({ form, cancel }: Props<Values>) {
  const { t } = useTranslation("platform");
  const showsSpinner = useDelayedPending(form.isSaving);

  return (
    <FieldActions status={form.isSaved ? t("saved") : undefined}>
      <Button
        type="submit"
        disabled={!form.isChanged}
        isPending={form.isSaving}
        showsSpinner={showsSpinner}
      >
        {t("save")}
      </Button>
      {form.isEditing && form.isChanged && (
        <Button type="button" variant="ghost" disabled={form.isSaving} onClick={form.discard}>
          {t("discard")}
        </Button>
      )}
      {cancel && (
        <Button
          variant="ghost"
          asChild
          aria-disabled={form.isSaving || undefined}
          onClick={(event: React.MouseEvent) => {
            if (form.isSaving) event.preventDefault();
          }}
        >
          {cancel}
        </Button>
      )}
    </FieldActions>
  );
}
