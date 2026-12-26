import { test, expect, expandAllFolds } from "./fixtures";

for (const lang of ["fr"] as const) {
  test(`${lang}: all task fields persist after save and reload`, async ({
    page,
  }) => {
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    const d = page.getByRole("dialog");

    // Group settings applied to all rooms.
    await d.locator("[name=bulk-minutes]").fill("11");
    await d.locator("[name=bulk-frequencyMode]").selectOption("monthly");
    await d.locator("[name=bulk-difficulty]").fill("1");
    await d.locator("[name=bulk-factor]").fill("2");
    await d.locator("[data-apply-group]").click();

    // Per-room overrides: every field, after the group application.
    await d.locator("[data-room-config=living] summary").click();
    await d.locator("[name=room-living-minutes]").fill("9");
    await d.locator("[name=room-living-frequencyMode]").selectOption("other");
    await d.locator("[name=room-living-frequencyCount]").fill("14");
    await d.locator("[name=room-living-difficulty]").fill("2");
    await d.locator("[name=room-living-factor]").fill("4");

    await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    await page.reload();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    await d.locator("[data-room-config=living] summary").click();
    await expect(d.locator("[name=room-living-minutes]")).toHaveValue("9");
    await expect(d.locator("[name=room-living-frequencyMode]")).toHaveValue(
      "other",
    );
    await expect(d.locator("[name=room-living-frequencyCount]")).toHaveValue(
      "14",
    );
    await expect(d.locator("[name=room-living-difficulty]")).toHaveValue("2");
    await expect(d.locator("[name=room-living-factor]")).toHaveValue("4");
  });

  test(`${lang}: group edits save without explicit apply and keep customized rooms`, async ({
    page,
  }) => {
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    const d = page.getByRole("dialog");

    // Customize one room first: it must not follow the group any more.
    await d.locator("[data-room-config=living] summary").click();
    await d.locator("[name=room-living-minutes]").fill("9");
    // Group edits alone must be recorded on save.
    await d.locator("[name=bulk-minutes]").fill("42");
    await d.locator("[name=bulk-frequencyMode]").selectOption("other");
    await d.locator("[name=bulk-frequencyCount]").fill("90");
    await d
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).not.toBeVisible();

    await page.reload();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    // The living room was customized and keeps its settings...
    await d.locator("[data-room-config=living] summary").click();
    await expect(d.locator("[name=room-living-minutes]")).toHaveValue("9");
    await expect(d.locator("[name=room-living-frequencyMode]")).toHaveValue(
      "weekly",
    );
    // ...while the room that follows the group recorded the group edits.
    await d.locator("[data-room-config=bedroom] summary").click();
    await expect(d.locator("[name=room-bedroom-minutes]")).toHaveValue("42");
    await expect(d.locator("[name=room-bedroom-frequencyMode]")).toHaveValue(
      "other",
    );
    await expect(d.locator("[name=room-bedroom-frequencyCount]")).toHaveValue(
      "90",
    );
  });
}

test("settings sections start collapsed and expand on demand", async ({ page }) => {
  await page.locator("[data-page=settings]").click();
  const toggle = page.locator('[data-fold="fold-catalog"]');
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#fold-catalog")).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#fold-catalog")).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#fold-catalog")).toBeHidden();
});
