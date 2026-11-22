import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { requireLocalSupabase } from "../../scripts/local-target.mjs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

test("connected household creation preserves local demo data", async ({
  page,
}) => {
  test.skip(
    !process.env.SUPABASE_SECRET_KEY,
    "Requires the local preproduction stack.",
  );
  const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const email = `qa.ui.${randomBytes(8).toString("hex")}@tidykinly.invalid`;
  const password = `Local.${randomBytes(20).toString("base64url")}!9a`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  expect(error).toBeNull();
  const id = data.user!.id;
  try {
    await page.goto("/");
    await expect(page.locator("footer .preprod")).toBeVisible();
    await page
      .getByRole("button", { name: "＋ Déclarer une tâche", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    const demoBefore = await page.evaluate(() =>
      localStorage.getItem("tidykinly.demo.v1"),
    );
    expect(demoBefore).toContain('"householdId":"demo"');
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await page.getByRole("dialog").getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("dialog").getByLabel("Mot de passe").fill(password);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByLabel("Nom du foyer")
      .fill("QA connected household");
    await page.getByRole("dialog").getByLabel("Votre prénom").fill("QA Owner");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Créer mon foyer", exact: true })
      .click();
    await expect(page.locator(".household")).toContainText(
      "QA connected household",
    );
    await expect(page.locator(".demo-banner")).toHaveCount(0);
    expect(
      await page.evaluate(() => localStorage.getItem("tidykinly.demo.v1")),
    ).toBe(demoBefore);
    await page
      .getByRole("button", { name: "Se déconnecter", exact: true })
      .click();
    await expect(page.locator(".demo-banner")).toBeVisible();
    await expect(page.locator(".household")).toContainText("Famille Martin");
  } finally {
    if (!/^[a-f0-9-]{36}$/.test(id))
      throw new Error("Invalid disposable account identifier.");
    const cleanup = spawnSync(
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
      {
        encoding: "utf8",
        input: `delete from private.households where id in (select household_id from private.memberships where user_id='${id}');`,
      },
    );
    expect(cleanup.status).toBe(0);
    const deleted = await admin.auth.admin.deleteUser(id);
    expect(deleted.error).toBeNull();
  }
});
