import { getGetMeQueryKey } from "@cantilevr/lume-api-client";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, onTestFinished } from "vitest";
import { anAccount } from "../../builders/account";
import { aMe } from "../../builders/identity";
import { anOwner, aPerson } from "../../builders/people";
import { answerOnRelease, api, API_URL, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

async function inAnAccount(language: "pt" | "en" = "en") {
  const account = anAccount();
  const me = aMe({ name: "Ana Ferreira", email: "ana@casaferreira.pt", language });
  const rendered = renderRoute(`/accounts/${account.id}`, {
    as: aPerson({ me, accounts: [account] }),
  });
  await screen.findByRole("button", { name: /Ana Ferreira/ });
  return { ...rendered, account, me };
}

async function openYourMenu() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /Ana Ferreira/ }));
  return user;
}

async function openLanguages() {
  const user = await openYourMenu();
  screen.getByRole("menuitem", { name: "Language" }).focus();
  await user.keyboard("{ArrowRight}");
  return user;
}

async function chooseLanguage(name: string) {
  const user = await openLanguages();
  (await screen.findByRole("menuitemradio", { name })).focus();
  await user.keyboard("{Enter}");
}

async function signOut() {
  const user = await openYourMenu();
  await user.click(screen.getByRole("menuitem", { name: "Sign out" }));
}

describe("Your menu", () => {
  it("shows your initials, name and email", async () => {
    // when
    await inAnAccount();

    // then
    const you = await screen.findByRole("button", { name: /Ana Ferreira/ });
    expect(you.textContent).toContain("AF");
    expect(you.textContent).toContain("ana@casaferreira.pt");
  });

  it("ticks your language", async () => {
    // given
    await inAnAccount();

    // when
    await openLanguages();

    // then
    const english = await screen.findByRole("menuitemradio", { name: "English" });
    expect(english.getAttribute("aria-checked")).toBe("true");
    expect(
      screen.getByRole("menuitemradio", { name: "Português" }).getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("links the terms, the privacy policy and the DPA, between the language and Sign out, in new tabs", async () => {
    // given
    await inAnAccount();

    // when
    await openYourMenu();

    // then
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Language",
      "Terms of service",
      "Privacy policy",
      "Data processing agreement",
      "Sign out",
    ]);
    expect(
      items.slice(1, 4).map((item) => [item.getAttribute("href"), item.getAttribute("target")]),
    ).toEqual([
      ["https://lumeserve.com/en/terms", "_blank"],
      ["https://lumeserve.com/en/privacy", "_blank"],
      ["https://lumeserve.com/en/data-processing-agreement", "_blank"],
    ]);
  });

  it("links the legal texts in Console's language", async () => {
    // given
    await inAnAccount("pt");

    // when
    await openYourMenu();

    // then
    expect(
      (await screen.findByRole("menuitem", { name: "Termos de serviço" })).getAttribute("href"),
    ).toBe("https://lumeserve.com/pt/terms");
    expect(
      screen.getByRole("menuitem", { name: "Política de privacidade" }).getAttribute("href"),
    ).toBe("https://lumeserve.com/pt/privacy");
    expect(
      screen.getByRole("menuitem", { name: "Acordo de tratamento de dados" }).getAttribute("href"),
    ).toBe("https://lumeserve.com/pt/data-processing-agreement");
  });

  it("switches the pages at once and saves your language", async () => {
    // given
    const sent: unknown[] = [];
    const { me, queryClient } = await inAnAccount();
    api.use(
      http.patch(`${API_URL}/identity/me`, async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json({ ...me, language: "pt" });
      }),
    );

    // when
    await chooseLanguage("Português");

    // then
    expect(await screen.findAllByRole("link", { name: "Início" })).not.toEqual([]);
    await waitFor(() => expect(sent).toEqual([{ language: "pt" }]));
    await waitFor(() =>
      expect(queryClient.getQueryData(getGetMeQueryKey())).toMatchObject({ language: "pt" }),
    );
    expect(document.documentElement.lang).toBe("pt-PT");
  });

  it("changes the tab's title at once, before your language is saved", async () => {
    // given
    const { me } = await inAnAccount();
    const saving = answerOnRelease("patch", "/identity/me", { ...me, language: "pt" });
    api.use(saving.handler);
    await waitFor(() => expect(document.title).toMatch(/^Home · /));

    // when
    await chooseLanguage("Português");

    // then
    await waitFor(() => expect(document.title).toMatch(/^Início · /));
    expect(screen.getAllByRole("link", { name: "Início" })).not.toEqual([]);
  });

  it("switches the tab's title back when saving your language fails", async () => {
    // given
    await inAnAccount();
    let fail = () => {};
    const failed = new Promise<void>((resolve) => (fail = resolve));
    onTestFinished(fail);
    api.use(
      http.patch(`${API_URL}/identity/me`, async () => {
        await failed;
        return HttpResponse.error();
      }),
    );
    await chooseLanguage("Português");
    await waitFor(() => expect(document.title).toMatch(/^Início · /));

    // when
    fail();

    // then
    await waitFor(() => expect(document.title).toMatch(/^Home · /));
  });

  it.each([
    ["it gets no answer", noAnswer("patch", "/identity/me")],
    ["it answers a 5xx", refuse("patch", "/identity/me", 500, "server.error")],
  ])("switches back, with a toast, when %s", async (_, failure) => {
    // given
    await inAnAccount();
    api.use(failure);

    // when
    await chooseLanguage("Português");

    // then
    expect(await screen.findByText("Couldn't change the language. Try again.")).toBeDefined();
    expect(screen.getAllByRole("link", { name: "Home" })).not.toEqual([]);
    expect(localStorage.getItem("lume.language")).toBe("en");
  });

  it("signs you out, back to /sign-in, forgetting the cache and the last account", async () => {
    // given
    let signedOut = false;
    const { router, queryClient } = await inAnAccount();
    api.use(
      http.delete(`${API_URL}/identity/sessions/current`, () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
      refuse("get", "/identity/me", 401, "auth.required"),
    );
    await waitFor(() => expect(localStorage.getItem("lume.lastAccount")).not.toBeNull());

    // when
    await signOut();

    // then
    await waitFor(() => expect(router.state.location.href).toBe("/sign-in"));
    expect(signedOut).toBe(true);
    expect(queryClient.getQueryData(getGetMeQueryKey())).toBeUndefined();
    expect(localStorage.getItem("lume.lastAccount")).toBeNull();
    expect(localStorage.getItem("lume.language")).toBe("en");
  });

  it("still signs you out, with no message, when signing out answers 401", async () => {
    // given
    const { router } = await inAnAccount();
    api.use(
      refuse("delete", "/identity/sessions/current", 401, "auth.required"),
      refuse("get", "/identity/me", 401, "auth.required"),
    );

    // when
    await signOut();

    // then
    await waitFor(() => expect(router.state.location.href).toBe("/sign-in"));
    expect(screen.queryByText("Your session ended. Sign in again.")).toBeNull();
  });

  it.each([
    ["answers a 5xx", refuse("delete", "/identity/sessions/current", 500, "server.error")],
    ["gets no answer", noAnswer("delete", "/identity/sessions/current")],
  ])("keeps you where you are, with a toast, when signing out %s", async (_, failure) => {
    // given
    const { router, account } = await inAnAccount();
    api.use(failure);

    // when
    await signOut();

    // then
    expect(await screen.findByText("Couldn't sign you out. Try again.")).toBeDefined();
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}`);
    expect(localStorage.getItem("lume.lastAccount")).toBe(account.id);
  });

  it.each([
    ["Keep editing", false, "/settings/details"],
    ["Discard", true, "/sign-in"],
  ])(
    "asks before signing out with unsaved changes, and %s decides",
    async (choice, signsOut, endsAt) => {
      // given
      let signedOut = false;
      const owner = anOwner();
      owner.me = aMe({ name: "Ana Ferreira" });
      const [account] = owner.accounts;
      const { router } = renderRoute(`/accounts/${account?.id}/settings/details`, { as: owner });
      api.use(
        http.delete(`${API_URL}/identity/sessions/current`, () => {
          signedOut = true;
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Name"), "!");
      api.use(refuse("get", "/identity/me", 401, "auth.required"));
      await signOut();
      const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });

      // when
      await user.click(within(dialog).getByRole("button", { name: choice }));

      // then
      await waitFor(() => expect(router.state.location.pathname.endsWith(endsAt)).toBe(true));
      expect(signedOut).toBe(signsOut);
    },
  );
});
