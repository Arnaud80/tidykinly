import { test, expect, signIn, expandAllFolds } from "./fixtures.ts";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const sql = (input: string) => {
  const result = spawnSync("docker", [
    "exec", "-i", "supabase_db_tidykinly-local", "psql", "-U", "postgres", "-d", "postgres", "-v", "ON_ERROR_STOP=1",
  ], { input, encoding: "utf8" });
  expect(result.status, result.stderr).toBe(0);
};

for (const lang of ["fr", "en"] as const) {
  test(`${lang}: compact household actions and inline icon editing`, { tag: lang === "en" ? ["@en-flow"] : [] }, async ({ page }, info) => {
    if (lang === "en") await page.locator("#language").click();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    const taskName = lang === "fr" ? "Tâche compact" : "Compact task";
    await page.locator("#add-task-button").click();
    await page.locator('[data-edit-task=""]').click();
    let dialog = page.getByRole("dialog");
    await dialog.locator("[name=taskName]").fill(taskName);
    await dialog.locator("[name=taskRooms][value=living]").check();
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    const task = page.locator(".catalog-list .catalog-task").filter({ hasText: taskName }).first();
    const edit = task.locator("[data-edit-task]");
    const remove = task.locator("[data-archive-task]");
    await expect(edit).toBeVisible();
    await expect(remove).toBeVisible();
    await expect(edit.locator("svg")).toBeVisible();
    await expect(remove.locator("svg")).toBeVisible();
    const buttonBox = await edit.boundingBox();
    expect(buttonBox!.width).toBe(44);
    expect(buttonBox!.height).toBe(44);
    const layout = await task.evaluate((item) => {
      const title = item.querySelector("h3")!.getBoundingClientRect();
      const actions = item.querySelector(".item-actions")!.getBoundingClientRect();
      const meta = item.querySelector("p")!.getBoundingClientRect();
      return { titleX: title.x, actionsX: actions.x, actionsY: actions.y, metaBottom: meta.bottom, height: item.getBoundingClientRect().height };
    });
    await page.screenshot({ path: `test-results/icon-actions-layout-${lang}-${info.project.name}.png`, fullPage: true, animations: "disabled" });
    expect(layout.actionsX).toBeGreaterThan(layout.titleX);
    expect(layout.actionsY).toBeLessThan(layout.metaBottom);
    expect(layout.height).toBeLessThan(140);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    // The list icon is static, without an edit pencil.
    await expect(task.locator("[data-edit-task-icon]")).toHaveCount(0);
    await expect(task.locator(".item-icon-static")).toBeVisible();
    await expect(task.locator(".item-icon-static .icon-pencil")).toHaveCount(0);
    // The pencil lives in the task sheet, opened from the row's edit action.
    await task.locator("[data-edit-task]").click();
    dialog = page.getByRole("dialog");
    await expect(dialog.locator("#form-icon-picker")).toBeHidden();
    await dialog.locator("[data-icon-toggle]").click();
    await expect(dialog.locator("#form-icon-picker")).toBeVisible();
    // The icon field keeps a single user-perceived character.
    await dialog.locator("[name=icon]").fill("ab");
    await expect(dialog.locator("[name=icon]")).toHaveValue("a");
    await dialog.locator("[name=icon]").fill("🚀🚀");
    await expect(dialog.locator("[name=icon]")).toHaveValue("🚀");
    await dialog.locator("[name=icon]").fill("🚀");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(task.locator(".item-icon-static")).toContainText("🚀");
    await page.reload();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await expect(task.locator(".item-icon-static")).toContainText("🚀");

    // Opening the ordinary editor keeps the picker collapsed and preserves input
    // when the picker is toggled without a render.
    await task.locator("[data-edit-task]").click();
    dialog = page.getByRole("dialog");
    await expect(dialog.locator("#form-icon-picker")).toBeHidden();
    await dialog.locator("[name=taskName]").fill(lang === "fr" ? "Brouillon conservé" : "Preserved draft");
    await dialog.locator("[data-icon-toggle]").click();
    await expect(dialog.locator("#form-icon-picker")).toBeVisible();
    await expect(dialog.locator("[name=taskName]")).toHaveValue(lang === "fr" ? "Brouillon conservé" : "Preserved draft");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);

    const room = page.locator(".room-setting-row").first();
    await expect(room.locator("[data-edit-room-icon]")).toHaveCount(0);
    await room.locator("[data-edit-room]").click();
    dialog = page.getByRole("dialog");
    await dialog.locator("[data-icon-toggle]").click();
    await expect(dialog.locator("#form-icon-picker")).toBeVisible();
    await dialog.locator("[name=icon]").fill("🚽");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(".room-setting-row").first()).toContainText("🚽");
    await page.screenshot({ path: `test-results/icon-actions-household-${lang}-${info.project.name}.png`, fullPage: true, animations: "disabled" });
  });
}

test("room and task icons stay independent", async ({ page }) => {
  // Demo tasks have no icon of their own: the card shows the neutral task
  // default, never the first room's icon.
  await page.locator("[data-page=tasks]").click();
  const vacuum = page.locator(".task-action-card").filter({ hasText: "aspirateur" }).first();
  await expect(vacuum.locator(".task-icon")).toHaveText("🧹");

  // Changing a room's icon must not change any task's icon.
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  const room = page.locator(".room-setting-row").filter({ hasText: "Salon" }).first();
  await room.locator("[data-edit-room]").click();
  let dialog = page.getByRole("dialog");
  await dialog.locator("[data-icon-toggle]").click();
  await dialog.locator("[name=icon]").fill("🚽");
  await dialog.locator("[type=submit]").click();
  await expect(dialog).toHaveCount(0);
  await page.locator("[data-page=tasks]").click();
  await expect(vacuum.locator(".task-icon")).toHaveText("🧹");
  // The room itself shows its new icon on the home dashboard.
  await page.locator("[data-page=home]").click();
  await expect(page.locator(".cleanliness-room").filter({ hasText: "Salon" }).first().locator(".cleanliness-icon")).toHaveText("🚽");

  // A task's own icon is independent too: it survives further room changes.
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  const task = page.locator(".catalog-list .catalog-task").filter({ hasText: "aspirateur" }).first();
  await task.locator("[data-edit-task]").click();
  dialog = page.getByRole("dialog");
  await dialog.locator("[data-icon-toggle]").click();
  await dialog.locator("[name=icon]").fill("🚀");
  await dialog.locator("[type=submit]").click();
  await expect(dialog).toHaveCount(0);
  await room.locator("[data-edit-room]").click();
  dialog = page.getByRole("dialog");
  await dialog.locator("[data-icon-toggle]").click();
  await dialog.locator("[name=icon]").fill("🌱");
  await dialog.locator("[type=submit]").click();
  await expect(dialog).toHaveCount(0);
  await page.locator("[data-page=tasks]").click();
  await expect(vacuum.locator(".task-icon")).toHaveText("🚀");
  await page.locator("[data-page=home]").click();
  await expect(page.locator(".cleanliness-room").filter({ hasText: "Salon" }).first().locator(".cleanliness-icon")).toHaveText("🌱");
});

test("an authorized non-manager edits settings with a read-only icon", async ({ page, connectedHousehold }) => {
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  // The owner sets the icon from the task sheet.
  await page.locator(".catalog-list .catalog-task [data-edit-task]").first().click();
  let dialog = page.getByRole("dialog");
  await dialog.locator("[data-icon-toggle]").click();
  await dialog.locator("[name=icon]").fill("🧹");
  await dialog.locator("[type=submit]").click();
  await expect(dialog).toHaveCount(0);
  sql(`update private.memberships set can_configure=true,can_manage=false where user_id=(select id from auth.users where email='${connectedHousehold.adultEmail}');`);
  await page.locator("#logout").click();
  await signIn(page, connectedHousehold.adultEmail, connectedHousehold.password);
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  const task = page.locator(".catalog-list .catalog-task").first();
  await expect(task.locator("[data-edit-task]")).toBeVisible();
  await expect(task.locator("[data-edit-task-icon]")).toHaveCount(0);
  await expect(task.locator(".item-icon-static")).toBeVisible();
  await expect(task.locator(".item-icon-static .icon-pencil")).toHaveCount(0);
  await task.locator("[data-edit-task]").click();
  dialog = page.getByRole("dialog");
  await expect(dialog.locator("[data-icon-toggle]")).toHaveCount(0);
  await expect(dialog.locator("[name=icon]")).toHaveCount(0);
  await expect(dialog.locator(".form-icon-editor")).toContainText("Seul un responsable du foyer");
  await dialog.locator("[name=taskName]").fill("Modification adulte");
  await dialog.locator("[type=submit]").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".catalog-list .catalog-task").first()).toContainText("Modification adulte");
  await expect(page.locator(".catalog-list .catalog-task").first().locator(".item-icon-static")).toContainText("🧹");
});

test("site administrators edit template and room-type icons with compact actions", async ({ page, connectedHousehold }, info) => {
  const suffix = randomBytes(5).toString("hex");
  let templateId = "", typeId = "";
  sql(`insert into private.site_administrators(user_id) select id from auth.users where email='${connectedHousehold.ownerEmail}' on conflict(user_id) do nothing;`);
  try {
    await page.reload();
    await expect(page.locator("[data-admin-toggle]")).toBeVisible();
    await page.locator("[data-admin-toggle]").click();
    let dialog = page.getByRole("dialog");
    await page.locator('[data-edit-template=""]').click();
    await dialog.locator("[name=fr]").fill(`Modèle ${suffix}`);
    await dialog.locator("[name=en]").fill(`Template ${suffix}`);
    await dialog.locator("[data-icon-toggle]").click();
    await dialog.locator("[name=icon]").fill("🧪");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    let item = page.locator(".catalog-task").filter({ hasText: suffix }).first();
    templateId = await item.locator("[data-edit-template]").getAttribute("data-edit-template") || "";
    expect(templateId).not.toBe("");
    await item.locator("[data-edit-template]").click();
    await dialog.locator("[data-icon-toggle]").click();
    await dialog.locator("[name=icon]").fill("🚀");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(".catalog-task").filter({ hasText: suffix }).first().locator(".item-icon-static")).toContainText("🚀");

    await page.locator("[data-page=admin-rooms]").click();
    await page.locator('[data-edit-room-type=""]').click();
    await dialog.locator("[name=fr]").fill(`Pièce ${suffix}`);
    await dialog.locator("[name=en]").fill(`Room ${suffix}`);
    await dialog.locator("[data-icon-toggle]").click();
    await dialog.locator("[name=icon]").fill("💼");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    item = page.locator(".catalog-task").filter({ hasText: suffix }).first();
    typeId = await item.locator("[data-edit-room-type]").getAttribute("data-edit-room-type") || "";
    expect(typeId).not.toBe("");
    await item.locator("[data-edit-room-type]").click();
    await dialog.locator("[data-icon-toggle]").click();
    await dialog.locator("[name=icon]").fill("🖥️");
    await dialog.locator("[type=submit]").click();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(".catalog-task").filter({ hasText: suffix }).first().locator(".item-icon-static")).toContainText("🖥️");
    await expect(page.locator("[data-toggle-room-type=custom]")).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    await page.goto("/design-system/?lang=fr");
    await expect(page.locator(".reference-item-actions .catalog-task")).toHaveCount(3);
    // A single pencil remains, on the sheet example; list icons stay static.
    await expect(page.locator(".reference-item-actions .icon-pencil")).toHaveCount(1);
    await expect(page.locator(".reference-item-actions .icon-pencil").first()).toHaveCSS("opacity", "1");
    await expect(page.locator(".reference-item-actions button:disabled")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator(".reference-item-actions").screenshot({ path: `test-results/icon-actions-design-system-${info.project.name}.png`, animations: "disabled" });
  } finally {
    if (templateId) sql(`delete from private.task_templates where id='${templateId}';`);
    if (typeId) sql(`delete from private.room_type_catalog where type='${typeId}';`);
    sql(`delete from private.site_administrators where user_id=(select id from auth.users where email='${connectedHousehold.ownerEmail}');`);
  }
});
