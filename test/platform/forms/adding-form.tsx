import {
  addWine,
  type AddWineRequest,
  schemas,
  type WineResponse,
} from "@cantilevr/lume-api-client";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import { render } from "@testing-library/react";
import type { DefaultValues } from "react-hook-form";
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
import { FormatsField } from "@/platform/forms/formats-field";
import { LumeForm } from "@/platform/forms/lume-form";
import { TagsField } from "@/platform/forms/tags-field";
import { TextField } from "@/platform/forms/text-field";
import { TranslatedField } from "@/platform/forms/translated-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";

export const accountId = "0f8fad5b-d9cb-469f-a165-70867728950e";

export const winesPath = `/accounts/${accountId}/cellar/wines`;

const empty: AddWineRequest = {
  producer: null,
  name: null,
  grapes: [],
  notes: null,
  offers: [],
};

const formatsText = {
  legend: "Formats",
  hint: "VAT included.",
  size: "Size",
  other: "Other",
  choose: "Choose a size",
  sizeRequired: "Choose the size.",
  millilitres: "Millilitres",
  units: "Units",
  price: "Price",
  label: "Label",
  labelHint: "Optional.",
  add: "Add a format",
  remove: "Remove this format",
  max: "Up to 3 formats.",
  priceRequired: "Enter the price.",
  priceInvalid: "Up to two decimals.",
  millilitresInvalid: "Enter the millilitres.",
  unitsInvalid: "Enter 1 or more.",
};

type Offers = DefaultValues<AddWineRequest>["offers"];

type Props = {
  onAdded: (wine: WineResponse) => void;
  offers?: Offers;
};

function AddingForm({ onAdded, offers }: Props) {
  const form = useLumeForm({
    schema: schemas.AddWineBody,
    defaults: { ...empty, offers: offers ?? [] },
    action: { run: (values) => addWine(accountId, values), pending: false },
    adds: { onAdded },
  });
  return (
    <LumeForm form={form}>
      <TextField form={form} name="producer" label="Producer" />
      <TranslatedField form={form} name="name" label="Name" languages={["pt"]} />
      <TagsField
        form={form}
        name="grapes"
        label="Grapes"
        duplicateText="Listed already."
        suggestions={[]}
        onTyped={() => {}}
      />
      <TranslatedField form={form} name="notes" label="Notes" languages={["pt"]} isMultiline />
      {offers && (
        <FormatsField
          form={form}
          name="offers"
          sizes={[{ label: "750 ml", volumeMl: 750, units: 1 }]}
          max={3}
          languages={["pt"]}
          text={formatsText}
        />
      )}
      <FormAlert failure={form.failure} />
      <FormActions form={form} cancel={<Link to={"/elsewhere" as never}>Cancel</Link>} />
    </LumeForm>
  );
}

export function renderAddingForm({ onAdded = () => {}, offers }: Partial<Props> = {}) {
  const root = createRootRoute({ component: Outlet });
  const formRoute = createRoute({
    getParentRoute: () => root,
    path: "/form",
    component: () => <AddingForm onAdded={onAdded} offers={offers} />,
  });
  const elsewhere = createRoute({
    getParentRoute: () => root,
    path: "/elsewhere",
    component: () => <h1>Elsewhere</h1>,
  });
  const router = createRouter({
    routeTree: root.addChildren([formRoute, elsewhere]),
    history: createMemoryHistory({ initialEntries: ["/form"] }),
  });
  render(<RouterProvider router={router} />);
  return { router };
}
