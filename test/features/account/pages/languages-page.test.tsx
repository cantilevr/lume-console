import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../builders/account";
import { anOwner, anOwnerWithout, aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answerOnRelease, api, apiUrl, refuse } from "@/platform/testing/api";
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

function answerCounts(accountId: string, total: number) {
  const asked: (string | null)[] = [];
  api.use(
    http.get(`${apiUrl}/accounts/${accountId}/cellar/named-only-in`, ({ request }) => {
      asked.push(new URL(request.url).searchParams.get("language"));
      return HttpResponse.json({ total });
    }),
  );
  return asked;
}

async function removeEnglish(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("checkbox", { name: "English" }));
  await user.click(screen.getByRole("button", { name: "Save" }));
  return screen.findByRole("alertdialog", { name: "Remove English?" });
}

describe("Languages", () => {
  it("shows an owner the account's languages, to change", async () => {
    // when
    await openAsOwner();

    // then
    const main = screen.getByRole("main");
    expect(within(main).getByRole("heading", { level: 1, name: "Languages" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Languages" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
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
    answerCounts(account.id, 0);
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
    answerCounts(account.id, 0);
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

  it("holds the form while it counts the published wines named only in English, then says how many go back to drafts", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    const counting = answerOnRelease("get", `/accounts/${account.id}/cellar/named-only-in`, {
      total: 3,
    });
    api.use(counting.handler);

    // when
    await user.click(screen.getByRole("checkbox", { name: "English" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Save" }).getAttribute("aria-busy")).toBe("true"),
    );
    expect(screen.getByRole("checkbox", { name: "Português" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Discard" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    counting.release();
    const dialog = await screen.findByRole("alertdialog", { name: "Remove English?" });
    expect(
      within(dialog).getByText(
        "3 published wines are named only in English and go back to drafts.",
      ),
    ).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("asks for the removed language's count, and says one wine in the singular", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["en", "pt"] });
    const asked = answerCounts(account.id, 1);

    // when
    const dialog = await removeEnglish(user);

    // then
    expect(asked).toEqual(["en"]);
    expect(
      within(dialog).getByText(
        "1 published wine is named only in English and goes back to drafts.",
      ),
    ).toBeDefined();
  });

  it("says nothing about wines when none would go back to drafts", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    answerCounts(account.id, 0);

    // when
    const dialog = await removeEnglish(user);

    // then
    expect(within(dialog).queryByText(/drafts/)).toBeNull();
  });

  it("says wines go back to drafts, without a number, when the count can't load", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    api.use(refuse("get", `/accounts/${account.id}/cellar/named-only-in`, 500, "server.error"));

    // when
    const dialog = await removeEnglish(user);

    // then
    expect(
      within(dialog).getByText("Published wines named only in English go back to drafts."),
    ).toBeDefined();
  });

  it("counts afresh on each Save", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    const asked = answerCounts(account.id, 2);
    const first = await removeEnglish(user);
    await user.click(within(first).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());

    // when
    await user.click(screen.getByRole("button", { name: "Save" }));

    // then
    await screen.findByRole("alertdialog", { name: "Remove English?" });
    expect(asked).toEqual(["en", "en"]);
  });

  it("counts no wines when the account has Cellar off", async () => {
    // given
    const { user } = await openAsOwner({ languages: ["pt", "en"], products: ["menu"] });

    // when
    const dialog = await removeEnglish(user);

    // then
    expect(within(dialog).queryByText(/drafts/)).toBeNull();
  });

  it("counts no wines for someone without cellar:wines:list", async () => {
    // given
    const person = anOwnerWithout(["cellar:wines:list"], { languages: ["pt", "en"] });
    const [opened] = person.accounts;
    if (!opened) throw new Error("anOwnerWithout gives an account");
    const user = userEvent.setup();
    renderRoute(`/accounts/${opened.id}/settings/languages`, { as: person });
    await screen.findByRole("checkbox", { name: "English" });

    // when
    const dialog = await removeEnglish(user);

    // then
    expect(within(dialog).queryByText(/drafts/)).toBeNull();
  });

  it("shows the form's stale alert when the languages changed elsewhere meanwhile", async () => {
    // given
    const { user, account } = await openAsOwner({ languages: ["pt", "en"] });
    api.use(refuse("put", `/accounts/${account.id}/languages`, 409, "conflict.stale"));
    answerCounts(account.id, 0);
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
    expect(
      await screen.findByRole("checkbox", {
        name: "English",
        description: "Choose at least one language.",
      }),
    ).toBeDefined();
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
  });
});
