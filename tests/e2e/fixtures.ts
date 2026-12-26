import { test as base, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { demoState } from "../../src/demo.ts";
import { requireLocalSupabase } from "../../scripts/local-target.mjs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export async function signIn(page: Page, email: string, password: string) {
  // Do not navigate away while a previous account's sign-out is still pending.
  await expect(page.locator("#logout")).toHaveCount(0);
  await page.goto("/");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page.locator("#auth-form").getByLabel("Adresse e-mail").fill(email);
  await page
    .locator("#auth-form")
    .getByLabel("Mot de passe", { exact: true })
    .fill(password);
  await page
    .locator("#auth-form")
    .getByRole("button", { name: "Se connecter", exact: true })
    .click();
  await expect(page.locator(".household")).toBeVisible();
}
export const test = base.extend<{
  connectedHousehold: {
    adultEmail: string;
    ownerEmail: string;
    password: string;
  };
}>({
  connectedHousehold: [
    async ({ page }, use) => {
      base.skip(
        !process.env.SUPABASE_SECRET_KEY,
        "Requires local preproduction",
      );
      const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
      const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const suffix = randomBytes(8).toString("hex");
      const password = `Local.${randomBytes(20).toString("base64url")}!9a`;
      const ownerEmail = `qa.owner.${suffix}@tidykinly.invalid`,
        adultEmail = `qa.adult.${suffix}@tidykinly.invalid`;
      const users: string[] = [];
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const state = demoState();
      state.householdId = randomUUID();
      const memberIds = new Map(
        state.members.map((member) => [member.id, randomUUID()]),
      );
      state.currentMemberId = memberIds.get("camille")!;
      state.members = state.members.map((m) => ({
        ...m,
        id: memberIds.get(m.id)!,
      }));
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
      try {
        for (const email of [ownerEmail, adultEmail]) {
          const { data, error } = await admin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
          });
          expect(error).toBeNull();
          users.push(data.user!.id);
        }
        const literal = (value: string) => `'${value.replaceAll("'", "''")}'`;
        sql(`begin; insert into private.households(id,state) values('${state.householdId}',${literal(JSON.stringify(state))}::jsonb);
        insert into private.memberships(id,household_id,user_id,role,can_validate) values ${state.members.map((m, i) => `('${m.id}','${state.householdId}',${users[i] ? `'${users[i]}'` : "null"},'${m.role}',${i === 0})`).join(",")}; commit;`);
        await signIn(page, ownerEmail, password);
        await use({ adultEmail, ownerEmail, password });
        expect(errors, "No browser runtime errors").toEqual([]);
      } finally {
        sql(`delete from private.households where id='${state.householdId}';`);
        for (const id of users)
          expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
      }
    },
    { auto: true },
  ],
});
export { expect };

// Settings sections start collapsed; expand every folded section on the page
// before interacting with their content. Re-query after each click: locators
// are lazy and a clicked toggle no longer matches the collapsed selector.
export async function expandAllFolds(page: Page) {
  for (let i = 0; i < 20; i++) {
    const toggle = page.locator("[data-fold][aria-expanded='false']").first();
    if ((await toggle.count()) === 0) return;
    await toggle.click();
  }
}
