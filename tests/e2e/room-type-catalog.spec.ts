import { test, expect, expandAllFolds } from "./fixtures.ts";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
const sql = (input: string) => {
  const result = spawnSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_tidykinly-local",
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    { input, encoding: "utf8" },
  );
  expect(result.status, result.stderr).toBe(0);
};
for (const lang of ["fr", "en"] as const)
  test(`${lang}: administrator manages room suggestions without changing household copies`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
    connectedHousehold,
  }, info) => {
    const client = createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const login = await client.auth.signInWithPassword({
      email: connectedHousehold.ownerEmail,
      password: connectedHousehold.password,
    });
    expect(login.error).toBeNull();
    sql(
      `insert into private.site_administrators(user_id) values('${login.data.user!.id}');`,
    );
    const suffix = randomBytes(4).toString("hex"),
      initial = {
        fr: "Pièce de recette " + suffix,
        en: "Acceptance room " + suffix,
      },
      renamed = { fr: "Bureau " + suffix, en: "Office " + suffix };
    const userSettings=async()=>{if(await page.locator("[data-admin-toggle]").getAttribute("aria-pressed")==="true")await page.locator("[data-admin-toggle]").click();await page.locator("[data-page=settings]").click();await expandAllFolds(page);};
    const adminSection=async(section:string)=>{if(await page.locator("[data-admin-toggle]").getAttribute("aria-pressed")==="false")await page.locator("[data-admin-toggle]").click();await page.locator(`[data-page=${section}]`).click();};
    let typeId = "";
    try {
      await page.reload();
    await page.locator("[data-admin-toggle]").click();
    await page.locator("[data-page=admin-rooms]").click();
      if (lang === "en") await page.locator("#language").click();
      const d = page.getByRole("dialog");
      await page.locator('[data-edit-room-type=""]').click();
      await d.locator("[name=fr]").fill(initial.fr);
      await d.locator("[name=en]").fill(initial.en);
      await d.locator("[data-icon-toggle]").click();
      await d.locator("[name=icon]").fill("💼");
      await d.locator("[type=submit]").click();
      await expect(d).toHaveCount(0);
      const catalog = (
        await client.rpc("task_catalog", { action: "list", payload: {} })
      ).data;
      typeId = catalog.roomTypes.find(
        (t: any) => t.name.fr === initial.fr,
      ).type;
      await userSettings();
      await page.locator('[data-edit-room=""]').click();
      await d.locator("[name=type]").selectOption(typeId);
      await d.locator("[type=submit]").click();
      await expect(d).toHaveCount(0);
      await expect(page.locator("#room-suggestions-form")).toHaveCount(0);
      const state = (await client.rpc("household_snapshot")).data,
        room = state.rooms.find((r: any) => r.type === typeId);
      await adminSection("admin-rooms");
      await page.locator(`[data-edit-room-type="${typeId}"]`).click();
      await d.locator("[name=fr]").fill(renamed.fr);
      await d.locator("[name=en]").fill(renamed.en);
      await d.locator("[data-icon-toggle]").click();
      await d.locator("[name=icon]").fill("🖥️");
      await d.locator("[type=submit]").click();
      await userSettings();
      await expect(
        page
          .locator(`[data-edit-room="${room.id}"]`)
          .locator("..")
          .locator(".."),
      ).toContainText(initial[lang]);
      await adminSection("admin-rooms");
      await page.locator(`[data-toggle-room-type="${typeId}"]`).click();
      await expect(
        page.locator(`[data-toggle-room-type="${typeId}"]`),
      ).toHaveAttribute("aria-label", lang === "fr" ? `Réactiver : ${renamed.fr}` : `Restore : ${renamed.en}`);
      await userSettings();
      await page.locator('[data-edit-room=""]').click();
      await expect(
        d.locator(`[name=type] option[value="${typeId}"]`),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
      await page.locator(`[data-edit-room="${room.id}"]`).click();
      await expect(d.locator("[name=type]")).toHaveValue(typeId);
      await d.locator("[name=customName]").fill("My room");
      await d.locator("[type=submit]").click();
      await expect(d).toHaveCount(0);
      await adminSection("admin-templates");
      await page.locator('[data-edit-template=""]').click();
      await expect(
        d.locator(`[name=templateTypes][value="${typeId}"]`),
      ).toHaveCount(0);
      await page.keyboard.press("Escape");
      await adminSection("admin-rooms");
      await page.locator(`[data-toggle-room-type="${typeId}"]`).click();
      await expect(
        page.locator(`[data-toggle-room-type="${typeId}"]`),
      ).toHaveAttribute("aria-label", lang === "fr" ? `Masquer : ${renamed.fr}` : `Hide : ${renamed.en}`);
      await adminSection("admin-templates");
      await page.locator('[data-edit-template=""]').click();
      await expect(
        d.locator(`[name=templateTypes][value="${typeId}"]`),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await adminSection("admin-rooms");
      await expect(
        page.locator("[data-toggle-room-type=custom]"),
      ).toBeDisabled();
      await adminSection("admin-rooms");
      await page.locator(`[data-edit-room-type="${typeId}"]`).click();
      await page.screenshot({
        path: `/tmp/tidykinly-room-type-${lang}-${info.project.name}.png`,
      });
      expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
        true,
      );
      await page.keyboard.press("Escape");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    } finally {
      if (typeId)
        sql(`delete from private.room_type_catalog where type='${typeId}';`);
      await client.auth.signOut();
    }
  });
