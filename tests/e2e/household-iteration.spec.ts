import { test, expect, signIn, expandAllFolds } from "./fixtures";
import type { Locator } from "@playwright/test";

for (const language of ["fr", "en"] as const) {
  const en = language === "en";
  test(`${language}: room necessity, cleanliness buttons, daily ranking and completion deletion`, { tag: en ? "@en-flow" : [] }, async ({ page }, info) => {
    if (en) await page.locator("#language").click();
    await expect(page.locator(".coverage")).toHaveCount(0);
    const scores = await page.locator(".cleanliness-room").evaluateAll((nodes) => nodes.map((node) => Number(node.querySelector("meter")?.getAttribute("value"))));
    expect(scores).toEqual([...scores].sort((a, b) => a - b));

    // Each task card shows the task's own cleanliness in the room, not the
    // room score shared by every task of the room.
    const cardPercent = async (locator: Locator) =>
      Number(((await locator.textContent()) || "").match(/(\d+)\s*%/)?.[1]);
    await page.locator('[data-room="living"]').click();
    const livingPercent = await cardPercent(page.locator('#room-details-living .task-action-card').first());
    await expect(page.locator("#room-details-living")).toContainText(en ? "Due date" : "Échéance");
    await page.locator('[data-room="bedroom"]').click();
    const bedroomPercent = await cardPercent(page.locator('#room-details-bedroom .task-action-card').first());
    await page.screenshot({ path: `test-results/room-task-cards-${language}-${info.project.name}.png`, fullPage: true, animations: "disabled" });
    // The Tasks page shows the most urgent configured room.
    await page.locator("[data-page=tasks]").click();
    await expect(page.locator('button[data-task="vacuum"]')).toContainText(`${Math.min(livingPercent, bedroomPercent)} %`);

    await page.locator("[data-page=ranking]").click();
    await page.locator("[data-period=day]").click();
    await expect(page.locator("[data-period=day]")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".points-chart-card")).toBeVisible();
    await expect(page.locator(".points-chart svg")).toHaveCount(1);
    await page.locator(".points-chart-data summary").click();
    await expect(page.locator(".points-chart-table")).toBeVisible();
    await page.locator("[data-period=month]").click();
    await expect(page.locator(".points-chart")).toHaveAttribute("aria-label", new RegExp(en ? "Month" : "Mois"));
    await page.locator('[data-period="12months"]').click();
    await expect(page.locator(".points-chart")).toHaveAttribute("aria-label", new RegExp(en ? "12 months" : "12 mois"));
    const firstPoint = page.locator(".points-chart-point").first();
    await firstPoint.click();
    await expect(page.locator(".points-chart-tooltip")).toBeVisible();
    await expect(page.locator(".points-chart-tooltip")).toContainText(await firstPoint.getAttribute("data-tooltip") || "");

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

test("household owner designates a connected adult as an additional manager", async ({ page, connectedHousehold }) => {
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  const adult = page.locator(".manager-member-list .member").filter({ hasText: "Alex" });
  await expect(adult).toBeVisible();
  await adult.getByRole("button", { name: "Désigner responsable", exact: true }).click();
  await expect(adult).toContainText("Responsable");
  await expect(adult.getByRole("button", { name: "Retirer les droits", exact: true })).toBeVisible();

  // Icons are edited from the sheet opened by the row's edit action; the
  // list icon itself stays static, without a pencil.
  await expect(page.locator("[data-edit-room-icon]")).toHaveCount(0);
  await page.locator(".room-setting-row [data-edit-room]").first().click();
  let editor = page.getByRole("dialog");
  await editor.locator("[data-icon-toggle]").click();
  await editor.locator('[data-icon-choice="🚽"]').click();
  await expect(editor.locator("#icon-value")).toHaveValue("🚽");
  await editor.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".room-setting-row").first()).toContainText("🚽");
  await expect(page.locator("[data-edit-task-icon]")).toHaveCount(0);
  await page.locator(".catalog-list .catalog-task [data-edit-task]").first().click();
  editor = page.getByRole("dialog");
  await editor.locator("[data-icon-toggle]").click();
  await editor.locator('[data-icon-choice="🧽"]').click();
  await editor.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".catalog-list").first()).toContainText("🧽");

  await page.locator("#logout").click();
  await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  await expect(page.locator("#household-managers-heading")).toBeVisible();
  await expect(page.locator(".manager-member-list")).toContainText("Retirer les droits");

  const editTask = page.locator(".catalog-task [data-edit-task]").first();
  await expect(editTask).toBeVisible();
  await editTask.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("#task-editor-form")).toBeVisible();
  await dialog.locator("[name=taskName]").fill("Tâche du responsable");
  await dialog.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".catalog-list").first()).toContainText("Tâche du responsable");
});

test("trophies use the history member filters and history sorts by execution date", async ({ page }, info) => {
  await page.locator("[data-page=trophies]").click();
  await expect(page.getByRole("heading", { name: "Trophées", exact: true })).toBeVisible();
  await expect(page.locator('#trophies-member option[value="me"]')).toHaveText("Mes trophés");
  const trophyOptions = await page.locator("#trophies-member option").evaluateAll((options) => options.map((option) => option.getAttribute("value")));
  await page.locator("#trophies-member").selectOption("all");
  await expect(page.locator(".trophy-member")).toHaveCount(3);
  await page.locator("#trophies-member").selectOption("me");
  await expect(page.locator(".trophy-member")).toHaveCount(1);
  await page.screenshot({ path: `test-results/trophies-${info.project.name}.png`, fullPage: true, animations: "disabled" });

  await page.locator("[data-page=history]").click();
  await expect(page.locator('#history-member option[value="me"]')).toHaveText("Mes tâches");
  const historyOptions = await page.locator("#history-member option").evaluateAll((options) => options.map((option) => option.getAttribute("value")));
  expect(historyOptions).toEqual(trophyOptions);
  const dates = await page.locator(".history-entry").evaluateAll((entries) => entries.map((entry) => entry.getAttribute("data-performed-at")!));
  expect(dates).toEqual([...dates].sort((a, b) => b.localeCompare(a)));
});

test("catalog deletion confirmation uses the flat danger color", async ({ page }) => {
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  await page.locator("[data-archive-task]").first().click();
  const confirmation = page.locator("[data-confirm-archive]");
  const styles = await confirmation.evaluate((button) => ({
    image: getComputedStyle(button).backgroundImage,
    color: getComputedStyle(button).backgroundColor,
  }));
  expect(styles.image).toBe("none");
  expect(styles.color).toBe("rgb(152, 69, 49)");
  await page.getByRole("dialog").getByRole("button", { name: "Annuler", exact: true }).click();
});

test("the points chart fits a smartphone and shows a tap tooltip", async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.locator("[data-page=ranking]").click();
  await page.locator('[data-period="12months"]').click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.locator(".points-chart").evaluate((chart) => chart.scrollWidth <= chart.clientWidth)).toBe(true);
  const pointsAligned = await page.locator(".points-chart svg").evaluate((svg) => {
    const vertices = new Set<string>();
    svg.querySelectorAll("polyline").forEach((polyline) => {
      polyline.getAttribute("points")!.trim().split(/\s+/).forEach((pair) => vertices.add(pair));
    });
    const circles = Array.from(svg.querySelectorAll("circle.points-chart-point"));
    return circles.length > 0 && circles.every((circle) =>
      vertices.has(`${circle.getAttribute("cx")},${circle.getAttribute("cy")}`),
    );
  });
  expect(pointsAligned).toBe(true);
  await page.locator(".points-chart-point").first().click();
  await expect(page.locator(".points-chart-tooltip")).toBeVisible();
  await page.screenshot({ path: `test-results/points-chart-${info.project.name}.png`, fullPage: true, animations: "disabled" });
});
