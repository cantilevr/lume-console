import { changeMe } from "@cantilevr/lume-api-client";
import type { QueryClient } from "@tanstack/react-query";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { anAccount } from "../../builders/account";
import { renderInAccount } from "./in-account";
import { changeLanguage } from "@/platform/i18n/language";
import { accessibilityViolations } from "@/platform/testing/accessibility";
import { answer, api, refuse } from "@/platform/testing/api";

function Page() {
  return <h1>Wines</h1>;
}

const cellarOff = { name: "Casa Ferreira", products: ["menu" as const] };

describe("Product off", () => {
  it("tells an owner the product isn't on, and how to turn it on", async () => {
    // when
    renderInAccount(anAccount({ ...cellarOff, permissions: ["account:details:change"] }), Page, {
      needingModule: "cellar",
    });

    // then
    expect(await screen.findByRole("heading", { level: 1, name: "Cellar isn't on" })).toBeDefined();
    expect(
      screen.getByText("Cellar isn't on for Casa Ferreira. Contact lume to turn it on."),
    ).toBeDefined();
    expect(screen.queryByRole("heading", { name: "Wines" })).toBeNull();
    expect(await accessibilityViolations()).toEqual([]);
  });

  it("tells anyone else only that it isn't on", async () => {
    // when
    renderInAccount(anAccount({ ...cellarOff, permissions: [] }), Page, {
      needingModule: "cellar",
    });

    // then
    expect(await screen.findByText("Cellar isn't on for Casa Ferreira.")).toBeDefined();
    expect(screen.queryByText(/Contact lume/)).toBeNull();
  });

  it("goes to the account's home", async () => {
    // given
    const user = userEvent.setup();
    const account = anAccount(cellarOff);
    const { router } = renderInAccount(account, Page, { needingModule: "cellar" });

    // when
    await user.click(await screen.findByRole("link", { name: "Go to home" }));

    // then
    await waitFor(() => expect(router.state.location.pathname).toBe(`/accounts/${account.id}`));
  });

  it("is in Portuguese for a person who reads Portuguese", async () => {
    // given
    await changeLanguage("pt");

    // when
    renderInAccount(anAccount({ ...cellarOff, permissions: ["account:details:change"] }), Page, {
      needingModule: "cellar",
    });

    // then
    expect(await screen.findByRole("heading", { name: "Cellar não está ativo" })).toBeDefined();
    expect(
      screen.getByText("Cellar não está ativo em Casa Ferreira. Contacte o lume para o ativar."),
    ).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir para o início" })).toBeDefined();
  });

  it("shows when a 403 product.off elsewhere tells you the product went off while you're on the page", async () => {
    // given
    const account = anAccount({ products: ["cellar"], permissions: ["cellar:wines:list"] });
    const { queryClient } = renderInAccount(account, Page, { needingModule: "cellar" });
    expect(await screen.findByRole("heading", { name: "Wines" })).toBeDefined();
    api.use(
      answer("get", `/accounts/${account.id}`, { ...account, products: ["menu"], permissions: [] }),
      refuse("patch", "/identity/me", 403, "product.off"),
    );

    // when
    await failToChangeLanguage(queryClient);

    // then
    expect(await screen.findByRole("heading", { name: "Cellar isn't on" })).toBeDefined();
  });
});

async function failToChangeLanguage(queryClient: QueryClient) {
  try {
    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => changeMe({ language: "pt" }) })
      .execute(undefined);
  } catch {
    return;
  }
}
