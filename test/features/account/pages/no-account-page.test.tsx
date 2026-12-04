import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { aMe } from "../../../builders/identity";
import { aPerson } from "../../../builders/people";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { renderRoute } from "@/platform/testing/render-route";

describe("No account", () => {
  it("says you're in no account yet, under the bar with your email", async () => {
    // when
    renderRoute("/", { as: aPerson({ me: aMe({ email: "ana@casa.pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { level: 1, name: "You're not in any account yet" }),
    ).toBeDefined();
    expect(
      screen.getByText("When someone gives you access to an account, it shows up here."),
    ).toBeDefined();
    expect(screen.getByText("lume")).toBeDefined();
    expect(screen.getByText("ana@casa.pt")).toBeDefined();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // when
    renderRoute("/", { as: aPerson({ me: aMe({ language: "pt" }) }) });

    // then
    expect(
      await screen.findByRole("heading", { name: "Ainda não pertence a nenhuma conta" }),
    ).toBeDefined();
    expect(
      screen.getByText("Quando alguém lhe der acesso a uma conta, ela aparece aqui."),
    ).toBeDefined();
  });
});
