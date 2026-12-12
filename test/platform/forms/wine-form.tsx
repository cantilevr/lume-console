import { addWine, type AddWineRequest, schemas } from "@cantilevr/lume-api-client";
import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import type { DefaultValues } from "react-hook-form";
import { LumeForm } from "@/platform/forms/lume-form";
import { type Checks, type LumeFormState, useLumeForm } from "@/platform/forms/use-lume-form";
import { api, apiUrl } from "@/platform/testing/api";

export const accountId = "0f8fad5b-d9cb-469f-a165-70867728950e";

export const winesPath = `/accounts/${accountId}/cellar/wines`;

type Fields = (form: LumeFormState<AddWineRequest>) => React.ReactNode;

type Props = {
  fields: Fields;
  defaults?: DefaultValues<AddWineRequest>;
  isSaving?: boolean;
  checks?: Checks<AddWineRequest>;
};

function WineForm({ fields, defaults = {}, isSaving = false, checks }: Props) {
  const form = useLumeForm({
    schema: schemas.AddWineBody,
    defaults: { grapes: [], offers: [], ...defaults },
    action: { run: (values) => addWine(accountId, values), pending: isSaving },
    checks,
  });
  return (
    <LumeForm form={form}>
      {fields(form)}
      <button type="submit">Save</button>
      <button type="button" onClick={form.discard}>
        Discard
      </button>
    </LumeForm>
  );
}

export function renderWineForm(fields: Fields, options: Omit<Props, "fields"> = {}) {
  render(<WineForm fields={fields} {...options} />);
}

export function recordAdds() {
  const sent: AddWineRequest[] = [];
  api.use(
    http.post(`${apiUrl}${winesPath}`, async ({ request }) => {
      sent.push((await request.json()) as AddWineRequest);
      return HttpResponse.json({});
    }),
  );
  return sent;
}

type SuggestingProps = {
  values: string[];
  onTyped?: (typed: string) => void;
  children: (suggesting: {
    suggestions: string[];
    onTyped: (typed: string) => void;
  }) => React.ReactNode;
};

/** A field's suggestions: those starting with what's typed, as `useSuggestions` gives them. */
export function Suggesting({ values, onTyped = () => {}, children }: SuggestingProps) {
  const [typed, setTyped] = useState("");
  const start = typed.trim().toLocaleLowerCase();
  return children({
    suggestions:
      start === "" ? [] : values.filter((value) => value.toLocaleLowerCase().startsWith(start)),
    onTyped: (text) => {
      setTyped(text);
      onTyped(text);
    },
  });
}
