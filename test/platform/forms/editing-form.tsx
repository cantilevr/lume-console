import {
  type AccountResponse,
  changeAccountDetails,
  getAccount,
  schemas,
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
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { FormAlert } from "@/platform/errors/form-alert";
import { FormActions } from "@/platform/forms/form-actions";
import { LumeForm } from "@/platform/forms/lume-form";
import { TextField } from "@/platform/forms/text-field";
import { useLumeForm } from "@/platform/forms/use-lume-form";
import { api, API_URL } from "@/platform/testing/api";

export const ACCOUNT_ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

export const starting = { name: "Casa Ferreira", whatsapp: "+351 912 345 678", version: 3 };

function valuesOf(account: AccountResponse) {
  return { name: account.name, whatsapp: account.whatsapp, version: account.version };
}

type Props = {
  sends?: "whole";
  inTurn?: <Result>(work: () => Promise<Result>) => Promise<Result>;
};

function EditingForm({ sends, inTurn }: Props) {
  const [isDone, setIsDone] = useState<boolean | null>(null);
  const form = useLumeForm({
    schema: schemas.ChangeAccountDetailsBody,
    defaults: starting,
    action: { run: (values) => changeAccountDetails(ACCOUNT_ID, values), pending: false, inTurn },
    edits: { valuesOf, loadLatest: async () => valuesOf(await getAccount(ACCOUNT_ID)), sends },
  });

  return (
    <LumeForm form={form}>
      <TextField form={form} name="name" label="Name" />
      <TextField form={form} name="whatsapp" label="WhatsApp" />
      <FormAlert failure={form.failure} />
      <FormActions form={form} />
      <button type="button" onClick={() => void submitFromOutside()}>
        Save from outside the form
      </button>
      {isDone !== null && <p>{isDone ? "It saved" : "It didn't save"}</p>}
      <button type="button" onClick={() => void form.focusFirstError()}>
        Focus the first error
      </button>
      <button type="button" onClick={() => form.takeVersion(3, 7)}>
        Changed elsewhere on this page, from 3 to 7
      </button>
      <button type="button" onClick={() => form.takeVersion(5, 9)}>
        Changed elsewhere on this page, from 5 to 9
      </button>
    </LumeForm>
  );

  async function submitFromOutside() {
    setIsDone(await form.submit());
  }
}

export function renderEditingForm({ sends, inTurn }: Props = {}) {
  const root = createRootRoute({ component: Outlet });
  const formRoute = createRoute({
    getParentRoute: () => root,
    path: "/form",
    component: () => (
      <>
        <Link to={"/elsewhere" as never}>Elsewhere</Link>
        <EditingForm sends={sends} inTurn={inTurn} />
      </>
    ),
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

export function anAnswer(account: Partial<AccountResponse> = {}): AccountResponse {
  return {
    id: ACCOUNT_ID,
    name: "Casa Ferreira",
    languages: ["pt"],
    logoUrl: null,
    address: null,
    whatsapp: "+351912345678",
    products: [],
    permissions: ["account:details:change"],
    version: 4,
    ...account,
  };
}

export function recordSaves(answers: AccountResponse[] = [anAnswer()]) {
  const sent: unknown[] = [];

  api.use(
    http.patch(`${API_URL}/accounts/${ACCOUNT_ID}`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(answers[Math.min(sent.length, answers.length) - 1]);
    }),
  );

  return sent;
}
