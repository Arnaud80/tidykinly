import { test, expect, signIn } from "./fixtures";

for (const language of ["fr", "en"] as const) {
  const en = language === "en";
  test(`${language}: room necessity, cleanliness buttons, daily ranking and completion deletion`, { tag: en ? "@en-flow" : [] }, async ({ page }) => {
    if (en) await page.locator("#language").click();
    await expect(page.locator(".coverage")).toHaveCount(0);
    const scores = await page.locator(".cleanliness-room").evaluateAll((nodes) => nodes.map((node) => Number(node.querySelector("meter")?.getAttribute("value"))));
    expect(scores).toEqual([...scores].sort((a, b) => a - b));

    await page.locator('[data-room="living"]').click();
    const roomScore = Number(await page.locator('[data-room="living"] meter').getAttribute("value"));
    const action = page.locator('#room-details-living .task-action-card').first();
    await expect(action).toContainText(`${Math.round(roomScore)} %`);
    await expect(page.locator("#room-details-living")).toContainText(en ? "Due date" : "Échéance");
    const bedroomScore = Number(await page.locator('[data-room="bedroom"] meter').getAttribute("value"));
    const expectedTaskScore = Math.round((roomScore + bedroomScore) / 2);
    await page.locator("[data-page=tasks]").click();
    await expect(page.locator('button[data-task="vacuum"]')).toContainText(`${expectedTaskScore} %`);

    await page.locator("[data-page=ranking]").click();
    await page.locator("[data-period=day]").click();
    await expect(page.locator("[data-period=day]")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".points-chart-card")).toBeVisible();
    await expect(page.locator(".points-chart svg")).toHaveCount(1);
    await page.locator(".points-chart-data summary").click();
    await expect(page.locator(".points-chart-table")).toBeVisible();
    await page.locator("[data-period=month]").click();
    await expect(page.locator(".points-chart")).toHaveAttribute("aria-label", new RegExp(en ? "Month" : "Mois"));
    await page.locator("[data-period=year]").click();
    await expect(page.locator(".points-chart")).toHaveAttribute("aria-label", new RegExp(en ? "Year" : "Année"));

    await page.locator("[data-page=tasks]").click();
    await page.locator(".task-action-card .task-copy").first().click();
    const declaration = page.getByRole("dialog");
    await declaration.locator("[data-select-all]").click();
    await declaration.getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true }).click();
    await page.locator("[data-page=history]").click();
    await expect(page.locator(".history-entry")).not.toHaveCount(0);
    await page.locator("[data-delete-completion]").first().click();
    await page.getByRole("dialog").getByRole("button", { name: en ? "Delete completion" : "Supprimer la réalisation", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".history-entry")).toHaveCount(0);
  });
}

test("household owner designates a connected adult administrator", async ({ page, connectedHousehold }) => {
  await page.locator("[data-page=settings]").click();
  const adult = page.locator(".admin-member-list .member").filter({ hasText: "Alex" });
  await expect(adult).toBeVisible();
  await adult.getByRole("button", { name: "Désigner administrateur", exact: true }).click();
  await expect(adult).toContainText("Administrateur");
  await expect(adult.getByRole("button", { name: "Retirer les droits", exact: true })).toBeVisible();

  await page.locator("[data-edit-room-icon]").first().click();
  await page.locator('[data-icon-choice="🚽"]').click();
  await expect(page.locator("#icon-value")).toHaveValue("🚽");
  await page.getByRole("dialog").getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".room-setting-row").first()).toContainText("🚽");
  await page.locator("[data-edit-task-icon]").first().click();
  await page.locator('[data-icon-choice="🧽"]').click();
  await page.getByRole("dialog").getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".catalog-list").first()).toContainText("🧽");

  await page.locator("#logout").click();
  await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
  await page.locator("[data-page=settings]").click();
  await expect(page.locator("#household-admins-heading")).toBeVisible();
  await expect(page.locator(".admin-member-list")).toContainText("Retirer les droits");
});
