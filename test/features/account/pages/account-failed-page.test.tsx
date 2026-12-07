import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { api, noAnswer, refuse } from "@/platform/testing/api";
import { renderRoute } from "@/platform/testing/render-route";

describe("This account couldn't load", () => {
  it("asks you to try again, with the reference", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(
      refuse("get", `/accounts/${accountId}`, 500, "server.error", {
        traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
      }),
    );

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson({ me: aMe({ email: "ana@casa.pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "This account couldn't load" }),
    ).toBeDefined();
    expect(screen.getByText("Check your connection and try again.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Try again" })).toBeDefined();
    expect(screen.getByText("4bf92f35")).toBeDefined();
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("shows no reference when there was no answer", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(noAnswer("get", `/accounts/${accountId}`));

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson() });

    // then
    expect(await screen.findByRole("button", { name: "Try again" })).toBeDefined();
    expect(screen.queryByText(/Reference/)).toBeNull();
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    const accountId = crypto.randomUUID();
    api.use(noAnswer("get", `/accounts/${accountId}`));

    // when
    renderRoute(`/accounts/${accountId}`, { as: aPerson({ me: aMe({ language: "pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { name: "Não foi possível carregar esta conta" }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeDefined();
  });
});
