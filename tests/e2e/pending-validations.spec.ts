import { test, expect, signIn } from "./fixtures";

for (const language of ["fr", "en"] as const) {
  const en = language === "en";
  test(`${language}: the owner validates and corrects pending declarations`, {
    tag: en ? "@en-flow" : [],
  }, async ({ page, connectedHousehold }) => {
    // Sign-ins happen with the default French labels; the language is switched
    // once the owner session is open.
    // An adult member declares a task for themselves: it stays provisional.
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
    await page
      .getByRole("button", { name: "Tâches", exact: true })
      .click();
    await page.locator("[data-task=vacuum]").click();
    const d = page.getByRole("dialog");
    await d.locator("[data-select-all]").click();
    await d
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    // The owner finds the declaration in the settings pending section.
    await page.locator("#logout").click();
    await signIn(page, connectedHousehold.ownerEmail, connectedHousehold.password);
    if (en) await page.locator("#language").click();
    await page.locator("[data-page=settings]").click();
    const pending = page
      .locator(".settings-card")
      .filter({ has: page.getByRole("heading", { name: en ? "Pending declarations" : "Déclarations en attente" }) });
    const entry = pending.locator(".history-entry");
    await expect(entry).toHaveCount(1);
    await expect(entry).toContainText(en ? "Completed by" : "Réalisée par");
    await expect(entry).toContainText("Alex");
    await page.screenshot({
      path: `/tmp/tidykinly-pending-section-${language}.png`,
    });

    // Correcting adjusts the time spent per room and recomputes the points.
    await entry.getByRole("button", { name: en ? "Correct" : "Corriger" }).click();
    await d.locator("[name=override-living]").fill("9");
    await expect(d.locator("#duration-preview")).toHaveText("19 min");
    await expect(d.locator("#point-preview")).toHaveText("29 points");
    await page.screenshot({
      path: `/tmp/tidykinly-pending-correction-${language}.png`,
    });
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(entry).toContainText("19 min");
    await expect(entry).toContainText("29 pts");
    // A correction stays pending: validation remains explicit.
    await expect(entry).toHaveCount(1);

    await entry
      .getByRole("button", { name: en ? "Validate" : "Valider" })
      .click();
    await expect(entry).toHaveCount(0);
    await expect(
      pending.getByText(
        en ? "No pending declarations." : "Aucune déclaration en attente.",
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: en ? "History" : "Historique", exact: true })
      .click();
    await expect(page.locator(".history-entry").first()).toContainText(
      en ? "Validated" : "Validée",
    );
    await expect(page.locator(".history-entry").first()).toContainText("29 pts");
  });
}
