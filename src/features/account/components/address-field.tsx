import { useId } from "react";
import { useController } from "react-hook-form";
import { useTranslation } from "react-i18next";
import type { AddressClaim } from "@/features/account/model/account";
import { describedBy, FieldFrame } from "@/platform/forms/field-frame";
import type { LumeFormState } from "@/platform/forms/use-lume-form";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/ui/input-group";

export const ADDRESS_PREFIX = "cellar.lumeserve.com/";

export function sharedLinkOf(address: string) {
  return `https://${ADDRESS_PREFIX}${address}`;
}

type Props = {
  form: LumeFormState<AddressClaim>;
  hasAddress: boolean;
};

export function AddressField({ form, hasAddress }: Props) {
  const { t } = useTranslation("account");
  const id = useId();
  const { field, fieldState } = useController({ control: form.methods.control, name: "address" });
  const error = fieldState.error?.message;
  const description = hasAddress ? t("addressHint") : t("addressNone");
  const described = describedBy(id, error, description);
  const prefixId = `${id}-prefix`;

  function lowercase(input: HTMLInputElement) {
    const { selectionStart, selectionEnd } = input;
    input.value = input.value.toLowerCase();
    input.setSelectionRange(selectionStart, selectionEnd);
    field.onChange(input.value);
  }

  return (
    <FieldFrame id={id} label={t("address")} error={error} description={description}>
      <InputGroup>
        <InputGroupAddon align="inline-start">
          <InputGroupText id={prefixId}>{ADDRESS_PREFIX}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          {...field}
          id={id}
          value={field.value}
          onChange={(event) => lowercase(event.target)}
          readOnly={form.isSaving}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          {...described}
          aria-describedby={[prefixId, described["aria-describedby"]].filter(Boolean).join(" ")}
        />
      </InputGroup>
    </FieldFrame>
  );
}
