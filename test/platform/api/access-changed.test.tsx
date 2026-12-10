import {
  type AccountResponse,
  changeMe,
  getGetAccountQueryKey,
  getGetMeQueryKey,
  LumeApiError,
} from "@cantilevr/lume-api-client";
import { QueryClient } from "@tanstack/react-query";
import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { anAccount } from "../../builders/account";
import { anOwner } from "../../builders/people";
import { answerWineCounts } from "../../builders/wine";
import { reloadAccessOn403 } from "@/platform/api/access-changed";
import { api, apiUrl, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

function refusal(status: number, code: string) {
  return new LumeApiError({ status, code, traceId: null });
}

function withAccounts(...accounts: AccountResponse[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const loads = accounts.map((account) => {
    const load = vi.fn().mockResolvedValue({ ...account });
    queryClient.setQueryDefaults(getGetAccountQueryKey(account.id), {
      queryFn: load,
      meta: { isAccount: true },
    });
    queryClient.setQueryData(getGetAccountQueryKey(account.id), account);
    return load;
  });
  const loadMe = vi.fn().mockResolvedValue({});
  queryClient.setQueryDefaults(getGetMeQueryKey(), { queryFn: loadMe });
  queryClient.setQueryData(getGetMeQueryKey(), {});
  return { queryClient, loads, loadMe };
}

describe("reloadAccessOn403", () => {
  it.each(["access.denied", "product.off"])(
    "reloads every account, then says access changed, on a 403 %s",
    async (code) => {
      // given
      const { queryClient, loads, loadMe } = withAccounts(anAccount(), anAccount());
      const onAccessChanged = vi.fn();

      // when
      reloadAccessOn403(refusal(403, code), queryClient, onAccessChanged);

      // then
      await vi.waitFor(() => expect(onAccessChanged).toHaveBeenCalledOnce());
      for (const load of loads) expect(load).toHaveBeenCalledOnce();
      expect(loadMe).not.toHaveBeenCalled();
    },
  );

  it("says the access changed when an account answers differently", async () => {
    // given
    const account = anAccount({ permissions: ["account:details:change"] });
    const { queryClient, loads } = withAccounts(account, anAccount());
    loads[0]?.mockResolvedValue({ ...account, permissions: [] });
    const onAccessChanged = vi.fn();

    // when
    reloadAccessOn403(refusal(403, "access.denied"), queryClient, onAccessChanged);

    // then
    await vi.waitFor(() => expect(onAccessChanged).toHaveBeenCalledWith(true));
  });

  it("says the access changed when an account now refuses you", async () => {
    // given
    const { queryClient, loads } = withAccounts(anAccount());
    loads[0]?.mockRejectedValue(refusal(403, "access.denied"));
    const onAccessChanged = vi.fn();

    // when
    reloadAccessOn403(refusal(403, "access.denied"), queryClient, onAccessChanged);

    // then
    await vi.waitFor(() => expect(onAccessChanged).toHaveBeenCalledWith(true));
  });

  it("says nothing changed when every account answers as before, so the route isn't loaded again", async () => {
    // given
    const { queryClient } = withAccounts(anAccount(), anAccount());
    const onAccessChanged = vi.fn();

    // when
    reloadAccessOn403(refusal(403, "access.denied"), queryClient, onAccessChanged);

    // then
    await vi.waitFor(() => expect(onAccessChanged).toHaveBeenCalledWith(false));
  });

  it("leaves the account's own load to the account's route", async () => {
    // given
    const account = anAccount();
    const { queryClient, loads } = withAccounts(account);
    const onAccessChanged = vi.fn();

    // when
    reloadAccessOn403(refusal(403, "access.denied"), queryClient, onAccessChanged, {
      meta: { isAccount: true },
    });

    // then
    expect(queryClient.isFetching()).toBe(0);
    expect(onAccessChanged).not.toHaveBeenCalled();
    expect(loads[0]).not.toHaveBeenCalled();
  });

  it.each([
    [403, "identity.link.invalid"],
    [404, "account.account.not_found"],
    [401, "auth.required"],
  ])("ignores a %i %s", async (status, code) => {
    // given
    const { queryClient, loads } = withAccounts(anAccount());
    const onAccessChanged = vi.fn();

    // when
    reloadAccessOn403(refusal(status, code), queryClient, onAccessChanged);

    // then
    expect(queryClient.isFetching()).toBe(0);
    expect(onAccessChanged).not.toHaveBeenCalled();
    expect(loads[0]).not.toHaveBeenCalled();
  });
});

async function changeLanguageAndFail(queryClient: QueryClient) {
  try {
    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => changeMe({ language: "pt" }) })
      .execute(undefined);
  } catch {
    return;
  }
}

describe("your access changing while you're in", () => {
  it("reloads the account, checks the route again, and says so once", async () => {
    // given
    const owner = anOwner();
    const [account] = owner.accounts as [AccountResponse];
    api.use(answerWineCounts(account.id));
    let loads = 0;
    const { router, queryClient } = renderRoute(`/accounts/${account.id}`, { as: owner });
    await vi.waitFor(() => expect(router.state.status).toBe("idle"));
    api.use(
      refuse("patch", "/identity/me", 403, "access.denied"),
      http.get(`${apiUrl}/accounts/${account.id}`, () => {
        loads += 1;
        return HttpResponse.json({ ...account, permissions: [] });
      }),
    );

    // when
    await Promise.all([changeLanguageAndFail(queryClient), changeLanguageAndFail(queryClient)]);

    // then
    expect(await screen.findByText("You can no longer do this.")).toBeDefined();
    expect(screen.getAllByText("You can no longer do this.")).toHaveLength(1);
    await vi.waitFor(() => expect(loads).toBeGreaterThan(0));
    expect(queryClient.getQueryData(getGetAccountQueryKey(account.id))).toMatchObject({
      permissions: [],
    });
  });

  it.each([
    [403, "access.denied"],
    [404, "account.account.not_found"],
  ])(
    "shows No access to this account when the account itself now answers %i %s",
    async (status, code) => {
      // given
      const owner = anOwner();
      const [account] = owner.accounts as [AccountResponse];
      api.use(answerWineCounts(account.id));
      const { router, queryClient } = renderRoute(`/accounts/${account.id}`, { as: owner });
      await vi.waitFor(() => expect(router.state.status).toBe("idle"));
      api.use(
        refuse("patch", "/identity/me", 403, "access.denied"),
        refuse("get", `/accounts/${account.id}`, status, code),
      );

      // when
      await changeLanguageAndFail(queryClient);

      // then
      expect(
        await screen.findByRole("heading", { name: "No access to this account" }),
      ).toBeDefined();
    },
  );
});
