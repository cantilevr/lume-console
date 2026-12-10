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
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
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

type Props = {
  onAdded: (wine: WineResponse) => void;
};

function AddingForm({ onAdded }: Props) {
  const form = useLumeForm({
    schema: schemas.AddWineBody,
    defaults: empty,
    action: { run: (values) => addWine(accountId, values), pending: false },
    adds: { onAdded },
  });
  return (
    <LumeForm form={form}>
      <TextField form={form} name="producer" label="Producer" />
      <TranslatedField form={form} name="name" label="Name" languages={["pt"]} />
      <TagsField form={form} name="grapes" label="Grapes" duplicateText="Listed already." />
      <TranslatedField form={form} name="notes" label="Notes" languages={["pt"]} isMultiline />
      <FormAlert failure={form.failure} />
      <FormActions form={form} cancel={<Link to={"/elsewhere" as never}>Cancel</Link>} />
    </LumeForm>
  );
}

export function renderAddingForm(onAdded: Props["onAdded"] = () => {}) {
  const root = createRootRoute({ component: Outlet });
  const formRoute = createRoute({
    getParentRoute: () => root,
    path: "/form",
    component: () => <AddingForm onAdded={onAdded} />,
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
