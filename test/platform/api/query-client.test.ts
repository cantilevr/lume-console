import { changeMe, getGetMeQueryKey, getMe } from "@cantilevr/lume-api-client";
import { describe, expect, it, vi } from "vitest";
import { aMe } from "../../builders/identity";
import { makeQueryClient } from "@/platform/api/query-client";
import { api, refuse } from "@/platform/testing/api";

describe("makeQueryClient", () => {
  it("ends the session when a query gets a 401 once you have answered", async () => {
    // given
    const onSessionEnded = vi.fn();
    const queryClient = makeQueryClient(onSessionEnded);
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    api.use(refuse("get", "/identity/me", 401, "auth.required"));

    // when
    const query = queryClient.fetchQuery({ queryKey: ["me again"], queryFn: () => getMe() });

    // then
    await expect(query).rejects.toThrow();
    expect(onSessionEnded).toHaveBeenCalledOnce();
  });

  it("ends the session when an action gets a 401 once you have answered", async () => {
    // given
    const onSessionEnded = vi.fn();
    const queryClient = makeQueryClient(onSessionEnded);
    queryClient.setQueryData(getGetMeQueryKey(), aMe());
    api.use(refuse("patch", "/identity/me", 401, "auth.required"));
    const action = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => changeMe({ language: "en" }) });

    // when
    const running = action.execute(undefined);

    // then
    await expect(running).rejects.toThrow();
    expect(onSessionEnded).toHaveBeenCalledOnce();
  });
});
