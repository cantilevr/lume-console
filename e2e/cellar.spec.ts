import { expect, test } from "@playwright/test";
import { changeLanguages } from "./support/account.ts";
import { onePagePdf, onePixelPng } from "./support/files.ts";
import { signInLinkFor } from "./support/mailpit.ts";
import { inviteOwner } from "./support/seed.ts";
import { CONSOLE_URL, FILES_URL } from "./support/services.ts";
import { addWine } from "./support/wines.ts";

test.describe("Cellar", () => {
  test("shows Cellar's card on the home, counting the wines added through the API", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const main = page.getByRole("main");
    await expect(main.getByText("No wines yet.")).toBeVisible();
    await addWine(page, owner.accountId, { producer: "Niepoort" });

    // when
    await page.reload();

    // then
    await expect(main.getByRole("heading", { level: 2, name: "Cellar" })).toBeVisible();
    await expect(main.getByText("0 published, 1 draft")).toBeVisible();
    await expect(main.getByRole("link", { name: "Open Cellar" })).toHaveAttribute(
      "href",
      `/accounts/${owner.accountId}/cellar/wines`,
    );
  });

  test("opens Wines from the sidebar in a new account", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const sidebar = page
      .getByRole("navigation")
      .filter({ has: page.getByRole("link", { name: "Home" }) });

    // when
    await sidebar.getByRole("link", { name: "Wines" }).click();

    // then
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}/cellar/wines`);
    await expect(page.getByRole("heading", { level: 1, name: "Wines" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "No wines yet" })).toBeVisible();
  });

  test("lists the wines added through the API", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    await addWine(page, owner.accountId, {
      producer: "Quinta do Crasto",
      name: { pt: "Reserva Vinhas Velhas" },
      region: "Douro",
      vintage: 2020,
      offers: [{ price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 }],
    });
    await addWine(page, owner.accountId, { producer: "Niepoort" });

    // when
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);

    // then
    await expect(page.getByText("2 wines")).toBeVisible();
    const rows = page.getByRole("table").getByRole("row");
    await expect(rows.nth(1).getByRole("cell")).toHaveText([
      "",
      "No name",
      "Niepoort",
      "",
      "NV",
      "Draft",
      "",
    ]);
    await expect(rows.nth(2).getByRole("cell")).toHaveText([
      "",
      "Reserva Vinhas Velhas",
      "Quinta do Crasto",
      "Douro",
      "2020",
      "Draft",
      "€12.50 · 750 ml",
    ]);
  });

  test("filters Wines by a producer picked from its suggestions", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    await addWine(page, owner.accountId, { producer: "Quinta do Crasto" });
    await addWine(page, owner.accountId, { producer: "Niepoort" });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);
    const main = page.getByRole("main");
    await expect(main.getByText("2 wines")).toBeVisible();

    // when
    await main.getByRole("combobox", { name: "Producer" }).fill("niep");
    await page.getByRole("option", { name: "Niepoort" }).click();

    // then
    await expect(page).toHaveURL(
      `${CONSOLE_URL}/accounts/${owner.accountId}/cellar/wines?producer=Niepoort`,
    );
    await expect(main.getByText("1 wine", { exact: true })).toBeVisible();
    const rows = main.getByRole("table").getByRole("row");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(1).getByRole("cell").nth(2)).toHaveText("Niepoort");
  });

  test("adds a wine with two formats from Wines, its producer picked from its suggestions, lands on its page, and opens it again from Wines", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    await addWine(page, owner.accountId, { producer: "Quinta do Crasto", region: "Douro" });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);
    await page.getByRole("main").getByRole("link", { name: "Add a wine" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Add a wine" })).toBeVisible();
    const wineTitle = page.getByRole("heading", {
      level: 1,
      name: "Quinta do Crasto Reserva Vinhas Velhas 2020",
    });

    // when
    await page.getByRole("combobox", { name: "Producer" }).fill("quinta");
    await page.getByRole("option", { name: "Quinta do Crasto" }).click();
    await page.getByLabel("Name").fill("Reserva Vinhas Velhas");
    await page.getByRole("combobox", { name: "Region" }).fill("Douro");
    await page.getByRole("combobox", { name: "Grapes" }).fill("Touriga Nacional");
    await page.getByRole("combobox", { name: "Grapes" }).press("Enter");
    await page.getByLabel("Vintage").fill("2020");
    await page.getByLabel("Alcohol").fill("14,5");
    await page.getByLabel("Tasting notes").fill("Ripe plum and violets.");
    await page.getByLabel("Price").fill("12,50");
    await page.getByRole("button", { name: "Add a format" }).click();
    await page.getByRole("combobox", { name: "Size" }).nth(1).click();
    await page.getByRole("option", { name: "Case of 6 x 750 ml" }).click();
    await page.getByLabel("Price").nth(1).fill("70");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(wineTitle).toBeVisible();
    const wineUrl = page.url();
    await page
      .getByRole("navigation")
      .filter({ has: page.getByRole("link", { name: "Home" }) })
      .getByRole("link", { name: "Wines" })
      .click();
    await expect(page.getByText("2 wines", { exact: true })).toBeVisible();
    await page.getByRole("table").getByRole("link", { name: "Reserva Vinhas Velhas" }).click();

    // then
    expect(wineUrl).toMatch(
      new RegExp(`^${CONSOLE_URL}/accounts/${owner.accountId}/cellar/wines/[0-9a-f-]{36}$`),
    );
    await expect(page).toHaveURL(wineUrl);
    await expect(wineTitle).toBeVisible();
    await expect(page.getByLabel("Price").nth(1)).toHaveValue("70.00");
  });

  test("refuses adding the same wine twice through Add a wine, and opens the first from the alert", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const addTheWine = async () => {
      await page.goto(`/accounts/${owner.accountId}/cellar/wines/new`);
      await page.getByRole("combobox", { name: "Producer" }).fill("Quinta do Crasto");
      await page.getByLabel("Name").fill("Reserva");
      await page.getByLabel("Vintage").fill("2019");
      await page.getByRole("button", { name: "Remove this format" }).click();
      await page.getByRole("button", { name: "Save" }).click();
    };
    const wineTitle = page.getByRole("heading", {
      level: 1,
      name: "Quinta do Crasto Reserva 2019",
    });
    await addTheWine();
    await expect(wineTitle).toBeVisible();
    const firstUrl = page.url();

    // when
    await addTheWine();
    await expect(page.getByRole("alert")).toContainText("You already have this wine.");
    await expect(page.getByLabel("Name")).toHaveValue("Reserva");
    await page.getByRole("link", { name: "Open it" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Discard" }).click();

    // then
    await expect(page).toHaveURL(firstUrl);
    await expect(wineTitle).toBeVisible();
  });

  test("opens a wine by its address, changes its price, and finds it changed after a reload", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const wine = await addWine(page, owner.accountId, {
      producer: "Quinta do Crasto",
      name: { pt: "Reserva" },
      vintage: 2019,
      offers: [{ price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 }],
    });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/${wine.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeVisible();

    // when
    await page.getByLabel("Price").fill("14,00");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await page.reload();

    // then
    await expect(page.getByLabel("Price")).toHaveValue("14.00");
  });

  test("removes a wine from its page, and no longer finds it on Wines", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const wine = await addWine(page, owner.accountId, {
      producer: "Quinta do Crasto",
      name: { pt: "Reserva" },
      vintage: 2019,
      offers: [{ price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 }],
    });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/${wine.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeVisible();

    // when
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();

    // then
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}/cellar/wines`);
    await expect(page.getByText("Wine removed.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Wines" })).toBeVisible();
    await expect(page.getByText("Quinta do Crasto")).toHaveCount(0);
  });

  test("publishes a wine from its page, and finds it published on Wines", async ({ page }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const wine = await addWine(page, owner.accountId, {
      producer: "Quinta do Crasto",
      name: { pt: "Reserva" },
      vintage: 2019,
      alcohol: 145,
      offers: [{ price: { cents: 1250, currency: "EUR" }, units: 1, volumeMl: 750 }],
    });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/${wine.id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Quinta do Crasto Reserva 2019" }),
    ).toBeVisible();

    // when
    await page.getByRole("button", { name: "Publish" }).click();

    // then
    await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible();
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);
    const row = page.getByRole("row").filter({ hasText: "Quinta do Crasto" });
    await expect(row.getByText("Published")).toBeVisible();
  });

  test("uploads a wine's photo from its page, and finds it on Wines, served from storage", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const wine = await addWine(page, owner.accountId, { producer: "Quinta do Crasto" });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/${wine.id}`);
    const photo = page.getByRole("group", { name: "Photo" });

    // when
    await photo.locator("input[type=file]").setInputFiles({
      name: "photo.png",
      mimeType: "image/png",
      buffer: onePixelPng,
    });
    await expect(photo.getByText("Saved", { exact: true })).toBeVisible();
    await page.goto(`/accounts/${owner.accountId}/cellar/wines`);

    // then
    const row = page.getByRole("row").filter({ hasText: "Quinta do Crasto" });
    const shown = row.locator("img");
    await expect(shown).toHaveAttribute("src", new RegExp(`^${FILES_URL}/`));
    await expect(shown).toHaveJSProperty("naturalWidth", 1);
  });

  test("uploads a wine's technical sheet from its page, and opens it from storage", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    const wine = await addWine(page, owner.accountId, { producer: "Quinta do Crasto" });
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/${wine.id}`);
    const sheet = page.getByRole("group", { name: "Technical sheet" });

    // when
    await sheet.locator("input[type=file]").setInputFiles({
      name: "ficha-tecnica.pdf",
      mimeType: "application/pdf",
      buffer: onePagePdf,
    });
    await expect(sheet.getByText("Saved", { exact: true })).toBeVisible();
    const link = sheet.getByRole("link", { name: "Technical sheet" });
    const opened = page.waitForEvent("popup");
    await link.click();

    // then
    // A headless browser downloads a PDF rather than showing it, so the new tab stays blank: the
    // test reads the address the link opened from the link itself.
    await opened;
    const href = await link.getAttribute("href");
    expect(href).toMatch(new RegExp(`^${FILES_URL}/`));
    const served = await page.request.get(href ?? "");
    expect(served.headers()["content-type"]).toBe("application/pdf");
    expect(await served.body()).toEqual(onePagePdf);
  });

  test("shows Add a wine's PT and EN switch, English first, once English is the main language", async ({
    page,
  }) => {
    // given
    const owner = await inviteOwner();
    await page.goto(await signInLinkFor(owner.email));
    await expect(page).toHaveURL(`${CONSOLE_URL}/accounts/${owner.accountId}`);
    await changeLanguages(page, owner.accountId, ["en", "pt"]);

    // when
    await page.goto(`/accounts/${owner.accountId}/cellar/wines/new`);

    // then
    const languages = page.getByRole("radiogroup", { name: "Language of Name" });
    await expect(languages.getByRole("radio")).toHaveText(["EN", "PT"]);
    await expect(languages.getByRole("radio", { name: "English" })).toBeChecked();
  });
});
