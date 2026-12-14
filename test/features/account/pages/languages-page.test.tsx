import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { anOwner, aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function openAsOwner(account: Parameters<typeof anOwner>[0] = {}) {
  const owner = anOwner(account);
  const [opened] = owner.accounts;
  if (!opened) throw new Error("anOwner gives an account");
  const user = userEvent.setup();
  renderRoute(`/accounts/${opened.id}/settings/languages`, { as: owner });
  await screen.findByRole("checkbox", { name: "English" });
  return { user, account: opened };
}

function recordSaves(accountId: string, answer: object) {
  const sent: unknown[] = [];
  api.use(
    http.put(`${apiUrl}/accounts/${accountId}/languages`, async ({ request }) => {
      sent.push(await request.json());
      return HttpResponse.json(answer);
    }),
  );
  return sent;
}

describe("Languages", () => {
  it("shows an owner the account's languages, to change", async () => {
    // when
    await openAsOwner();

    // then
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: "Languages" })).toBeDefined();
    expect(screen.getByRole("checkbox", { name: "Português", checked: true })).toBeDefined();
    expect(screen.getByRole("checkbox", { name: "English", checked: false })).toBeDefined();
    await waitFor(() => expect(document.title).toBe("Languages · Casa Ferreira · lume"));
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("saves English as the main language, the main one first, without asking", async () => {
    // given
    const { user, account } = await openAsOwner({ version: 1 });
    const sent = recordSaves(account.id, { ...account, languages: ["en", "pt"], version: 2 });

    // when
    await user.click(screen.getByRole("checkbox", { name: "English" }));
    await user.click(screen.getByRole("radio", { name: "English" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await expect.poll(() => sent).toEqual([{ languages: ["en", "pt"], version: 1 }]);
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("radio", { name: "English", checked: true })).toBeDefined();
  });

  it("asks before removing a language, and saves nothing when cancelled", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    const sent = recordSaves(account.id, account);
    await user.click(screen.getByRole("checkbox", { name: "English" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Remove English?" });
    expect(
      within(dialog).getByText(
        "Texts in English are kept, hidden. Adding English back shows them again.",
      ),
    ).toBeDefined();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    // then
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);
    expect(screen.getByRole("checkbox", { name: "English", checked: false })).toBeDefined();
  });

  it("removes a language once Remove is confirmed, leaving the account with the other", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"], version: 4 });
    const sent = recordSaves(account.id, { ...account, languages: ["pt"], version: 5 });
    await user.click(screen.getByRole("checkbox", { name: "English" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    const dialog = await screen.findByRole("alertdialog", { name: "Remove English?" });
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    await expect.poll(() => sent).toEqual([{ languages: ["pt"], version: 4 }]);
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(await screen.findByText("Saved")).toBeDefined();
    expect(screen.getByRole("checkbox", { name: "Português", checked: true })).toBeDefined();
  });

  it("shows the form's stale alert when the languages changed elsewhere meanwhile", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    api.use(refuse("put", `/accounts/${account.id}/languages`, 409, "conflict.stale"));
    await user.click(screen.getByRole("checkbox", { name: "English" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // when
    const dialog = await screen.findByRole("alertdialog", { name: "Remove English?" });
    await user.click(within(dialog).getByRole("button", { name: "Remove" }));

    // then
    expect(
      await screen.findByText("This was changed by someone else since you opened it."),
    ).toBeDefined();
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("shows the API's refusal of the languages under them", async () => {
    // given
    const { user, account } = await openAsOwner();
    api.use(
      refuse("put", `/accounts/${account.id}/languages`, 422, "request.invalid", {
        errors: [{ field: "languages", code: "languages.required", params: {} }],
      }),
    );
    await user.click(screen.getByRole("checkbox", { name: "English" }));

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    expect(await screen.findByText("Choose at least one language.")).toBeDefined();
  });

  it("shows the languages as a value, the main one first, to someone who may not change them", async () => {
    // given
    const account = anAccount({ languages: ["en", "pt"], permissions: ["account:accounts:view"] });

    // when
    renderRoute(`/accounts/${account.id}/settings/languages`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    expect(await screen.findByText("English, Português")).toBeDefined();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });
});
