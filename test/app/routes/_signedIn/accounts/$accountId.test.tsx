import { getGetAccountQueryKey } from "@cantilevr/lume-api-client";
import { screen, waitFor } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../../../builders/account";
import { aMe } from "../../../../builders/identity";
import { aPerson } from "../../../../builders/people";
import { answer, api, API_URL, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("an account's route", () => {
  it("remembers the account as the last one opened in this browser", async () => {
    // given
    const account = anAccount();

    // when
    const { router } = renderRoute(`/accounts/${account.id}`, {
      as: aPerson({ accounts: [account] }),
    });

    // then
    await waitFor(() => expect(router.state.status).toBe("idle"));
    expect(localStorage.getItem("lume.lastAccount")).toBe(account.id);
  });

  it("shows the account once it loads, more than a second after the spinner shows", async () => {
    // given
    const account = anAccount();
    api.use(
      answer("get", "/identity/me", aMe()),
      answer("get", "/accounts", { items: [account], next: null, total: null }),
      http.get(`${API_URL}/accounts/${account.id}`, async () => {
        await delay(2000);
        return HttpResponse.json(account);
      }),
    );

    // when
    const { router } = renderRoute(`/accounts/${account.id}`);

    // then
    expect(await screen.findByRole("status")).toBeDefined();
    expect(await screen.findByRole("heading", { name: account.name })).toBeDefined();
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}`);
  });

  it.each([
    [403, "access.denied"],
    [404, "account.account.not_found"],
  ])("shows No access to this account when it answers %i", async (status, code) => {
    // given
    const accountId = crypto.randomUUID();
    api.use(refuse("get", `/accounts/${accountId}`, status, code));

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson() });

    // then
    expect(await screen.findByRole("heading", { name: "No access to this account" })).toBeDefined();
    expect(localStorage.getItem("lume.lastAccount")).toBeNull();
  });

  it("shows No access to this account for an id that isn't one, without asking the API", async () => {
    // given
    const asked: string[] = [];
    api.use(
      http.get(`${API_URL}/accounts/:accountId`, ({ params }) => {
        asked.push(String(params.accountId));
        return HttpResponse.json({});
      }),
    );

    // when
    renderRoute("/accounts/not-an-id", { as: aPerson() });

    // then
    expect(await screen.findByRole("heading", { name: "No access to this account" })).toBeDefined();
    expect(asked).toEqual([]);
  });

  it("shows This account couldn't load when it gets no answer", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(noAnswer("get", `/accounts/${accountId}`));

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson() });

    // then
    expect(
      await screen.findByRole("heading", { name: "This account couldn't load" }),
    ).toBeDefined();
  });

  it("shows This account couldn't load when it answers a 5xx", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(refuse("get", `/accounts/${accountId}`, 500, "server.error"));

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson() });

    // then
    expect(
      await screen.findByRole("heading", { name: "This account couldn't load" }),
    ).toBeDefined();
  });

  it.each([
    ["no answer", noAnswer("get", "/accounts")],
    ["a 5xx", refuse("get", "/accounts", 500, "server.error")],
  ])("shows This account couldn't load when your accounts get %s", async (_, failure) => {
    // given
    const account = anAccount();
    api.use(
      answer("get", "/identity/me", aMe()),
      answer("get", `/accounts/${account.id}`, account),
      failure,
    );

    // when
    renderRoute(`/accounts/${account.id}`);

    // then
    expect(
      await screen.findByRole("heading", { name: "This account couldn't load" }),
    ).toBeDefined();
  });

  it("loads the account again on Try again", async () => {
    // given
    const account = anAccount();
    api.use(noAnswer("get", `/accounts/${account.id}`));
    const { router } = renderRoute(`/accounts/${account.id}`, { as: aPerson() });
    const tryAgain = await screen.findByRole("button", { name: "Try again" });
    api.use(answer("get", `/accounts/${account.id}`, account));

    // when
    tryAgain.click();

    // then
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "This account couldn't load" })).toBeNull(),
    );
    expect(router.state.location.pathname).toBe(`/accounts/${account.id}`);
    expect(localStorage.getItem("lume.lastAccount")).toBe(account.id);
  });

  it("sends you to /sign-in?ended when your session ends as the account reloads", async () => {
    // given
    const account = anAccount();
    const { router, queryClient } = renderRoute(`/accounts/${account.id}`, {
      as: aPerson({ accounts: [account] }),
    });
    await waitFor(() => expect(router.state.status).toBe("idle"));
    api.use(
      refuse("get", "/identity/me", 401, "auth.required"),
      refuse("get", `/accounts/${account.id}`, 401, "auth.required"),
    );

    // when
    await queryClient.refetchQueries({ queryKey: getGetAccountQueryKey(account.id) });

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe("/sign-in"));
    expect(router.state.location.searchStr).toMatch(/^\?ended/);
  });
});
