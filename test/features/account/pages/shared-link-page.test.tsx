import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { anOwner, anOwnerWithout } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function openAsOwner(account: Parameters<typeof anOwner>[0] = {}) {
  const owner = anOwner(account);
  const [opened] = owner.accounts;
  if (!opened) throw new Error("anOwner gives an account");
  const user = userEvent.setup();
  renderRoute(`/accounts/${opened.id}/settings/shared-link`, { as: owner });
  await screen.findByRole("textbox", { name: "Address" });
  return { user, account: opened };
}

function recordClaims(accountId: string, answer: object) {
  const sent: unknown[] = [];
  api.use(
    http.put(`${apiUrl}/accounts/${accountId}/address`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(answer);
    }),
  );
  return sent;
}

async function typeAddress(
  user: ReturnType<typeof userEvent.setup>,
  address: string,
  label = "Address",
) {
  const field = await screen.findByRole("textbox", { name: label });
  await user.clear(field);
  await user.type(field, address);
}

function cellarLine() {
  const main = within(screen.getByRole("main"));
  return main.queryByText("Cellar")?.closest<HTMLElement>("[data-slot=link-row]") ?? null;
}

function theCellarLine() {
  const line = cellarLine();
  if (!line) throw new Error("no Cellar line");
  return within(line);
}

describe("Shared link", () => {
  it("asks an owner with no address yet to choose one", async () => {
    // when
    await openAsOwner({ address: null });

    // then
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: "Shared link" })).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Address" })).toHaveProperty("value", "");
    expect(screen.getByText("Choose the address buyers will see.")).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Shared link · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows an owner the address that's set, to change", async () => {
    // when
    await openAsOwner({ address: "casa-ferreira" });

    // then
    expect(screen.getByRole("textbox", { name: "Address" })).toHaveProperty(
      "value",
      "casa-ferreira",
    );
    expect(screen.getByText("3 to 40 letters, digits and hyphens.")).toBeDefined();
  });

  it("saves a first address at once, without asking", async () => {
    // given
    const { user, account } = await openAsOwner({ address: null });
    const sent = recordClaims(account.id, { ...account, address: "quinta-x" });

    // when
    await typeAddress(user, "quinta-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ address: "quinta-x" }]);
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByText("3 to 40 letters, digits and hyphens.")).toBeDefined();
  });

  it("asks before changing an address that's set, naming the old link, and saves nothing when cancelled", async () => {
    // given
    const { user, account } = await openAsOwner({ address: "casa-ferreira" });
    const sent = recordClaims(account.id, account);
    await typeAddress(user, "quinta-x");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Change the shared link?" });
    expect(
      within(dialog).getByText(
        "Links already sent with cellar.lumeserve.com/casa-ferreira stop working, and the old address can be taken by another account.",
      ),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);
    expect(screen.getByRole("textbox", { name: "Address" })).toHaveProperty("value", "quinta-x");
  });

  it("changes an address that's set once Change is confirmed", async () => {
    // given
    const { user, account } = await openAsOwner({ address: "casa-ferreira" });
    const sent = recordClaims(account.id, { ...account, address: "quinta-x" });
    await typeAddress(user, "quinta-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    const dialog = await screen.findByRole("alertdialog", { name: "Change the shared link?" });
    await user.click(within(dialog).getByRole("button", { name: "Change" }));

    // then
    await expect.poll(() => sent).toEqual([{ address: "quinta-x" }]);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(await screen.findByText("Saved")).toBeDefined();
  });

  it("refuses an address the schema doesn't allow before asking or sending", async () => {
    // given
    const { user, account } = await openAsOwner({ address: "casa-ferreira" });
    const sent = recordClaims(account.id, account);
    await typeAddress(user, "quinta-");

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByText(
        "Use 3 to 40 lowercase letters, digits and single hyphens, not at the start or end.",
      ),
    ).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(sent).toEqual([]);
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Address" }));
  });

  it("shows the API's refusal of a taken address under the field", async () => {
    // given
    const { user, account } = await openAsOwner({ address: null });
    api.use(
      refuse("put", `/accounts/${account.id}/address`, 422, "request.invalid", {
        errors: [{ field: "address", code: "account.address.taken", params: {} }],
      }),
    );

    // when
    await typeAddress(user, "quinta-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(
      await screen.findByText("Another account has this address. Choose another."),
    ).toBeDefined();
    expect(screen.getByRole("textbox", { name: "Address" }).getAttribute("aria-invalid")).toBe(
      "true",
    );
  });

  it("shows the address as a value to someone who may not claim one", async () => {
    // given
    const someone = anOwnerWithout(["account:address:claim"], { address: "casa-ferreira" });
    const [account] = someone.accounts;

    // when
    renderRoute(`/accounts/${account?.id}/settings/shared-link`, { as: someone });

    // then
    expect(await screen.findByText("casa-ferreira")).toBeDefined();
    expect(screen.getByText("Address")).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("shows Not set to someone who may not claim one, when there's none", async () => {
    // given
    const someone = anOwnerWithout(["account:address:claim"], { address: null });
    const [account] = someone.accounts;

    // when
    renderRoute(`/accounts/${account?.id}/settings/shared-link`, { as: someone });

    // then
    expect(await screen.findByText("Not set")).toBeDefined();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const owner = anOwner({ address: "casa-ferreira" });
    const [account] = owner.accounts;
    const user = userEvent.setup();
    renderRoute(`/accounts/${account?.id}/settings/shared-link`, {
      as: { ...owner, me: aMe({ language: "pt" }) },
    });
    await typeAddress(user, "quinta-x", "Endereço");
    expect(screen.getByRole("heading", { level: 1, name: "Link partilhado" })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Link partilhado · Casa Ferreira · lume"));

    // when
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    // then
    const dialog = await screen.findByRole("alertdialog", { name: "Alterar o link partilhado?" });
    expect(within(dialog).getByRole("button", { name: "Alterar" })).toBeDefined();
  });

  it("shows Cellar's link, with Copy and Open, once there's an address", async () => {
    // when
    await openAsOwner({ address: "quinta-x", products: ["cellar"] });

    // then
    const line = theCellarLine();
    expect(line.getByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    expect(line.getByRole("button", { name: "Copy" })).toBeDefined();
    expect(line.getByRole("link", { name: "Open" }).getAttribute("href")).toBe(
      "https://cellar.lumeserve.com/quinta-x",
    );
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows no link before there's an address", async () => {
    // when
    await openAsOwner({ address: null, products: ["cellar"] });

    // then
    expect(cellarLine()).toBeNull();
  });

  it("shows Cellar's link once a first address is saved", async () => {
    // given
    const { user, account } = await openAsOwner({ address: null, products: ["cellar"] });
    recordClaims(account.id, { ...account, address: "quinta-x" });

    // when
    await typeAddress(user, "quinta-x");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    expect(theCellarLine().getByRole("button", { name: "Copy" })).toBeDefined();
  });

  it("shows no Cellar line with Cellar off, and the address can still be set", async () => {
    // when
    await openAsOwner({ address: "quinta-x", products: ["menu"] });

    // then
    expect(cellarLine()).toBeNull();
    expect(screen.getByRole("textbox", { name: "Address" })).toBeDefined();
  });

  it("shows no Cellar line to someone who may not list its wines", async () => {
    // given
    const someone = anOwnerWithout(["cellar:wines:list"], {
      address: "quinta-x",
      products: ["cellar"],
    });

    // when
    renderRoute(`/accounts/${someone.accounts[0]?.id}/settings/shared-link`, { as: someone });

    // then
    expect(await screen.findByRole("textbox", { name: "Address" })).toBeDefined();
    expect(cellarLine()).toBeNull();
  });

  it("shows Cellar's link as a value, without Copy and Open, to someone who may not claim an address", async () => {
    // given
    const someone = anOwnerWithout(["account:address:claim"], {
      address: "quinta-x",
      products: ["cellar"],
    });

    // when
    renderRoute(`/accounts/${someone.accounts[0]?.id}/settings/shared-link`, { as: someone });

    // then
    expect(await screen.findByText("cellar.lumeserve.com/quinta-x")).toBeDefined();
    const line = theCellarLine();
    expect(line.queryByRole("button")).toBeNull();
    expect(line.queryByRole("link")).toBeNull();
  });
});
