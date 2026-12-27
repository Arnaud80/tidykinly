import { test, expect, type Page } from "@playwright/test";
import { expandAllFolds } from "./fixtures.ts";
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { requireLocalSupabase } from "../../scripts/local-target.mjs";
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

test("an account keeps its own household and joins another one, switching between both", async ({
  page,
  browser,
  request,
}) => {
  test.setTimeout(120000);
  test.skip(!process.env.SUPABASE_SECRET_KEY, "Requires local preproduction");
  const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ids: string[] = [];
  const contexts: Awaited<ReturnType<typeof browser.newContext>>[] = [];
  const suffix = randomBytes(8).toString("hex");
  const password = `Local.${randomBytes(20).toString("base64url")}!9a`;
  const emails = [
    `owner.${suffix}@tidykinly.invalid`,
    `joiner.${suffix}@tidykinly.invalid`,
  ];
  const signup = async (p: Page, index: number, household: string) => {
    await p.goto("/");
    await p
      .getByRole("button", { name: "Créer mon compte", exact: true })
      .first()
      .click();
    await p.locator("#auth-form").getByLabel("Adresse e-mail").fill(emails[index]);
    await p.locator("#auth-password").fill(password);
    await p.locator("#auth-password-confirmation").fill(password);
    await p
      .locator("#auth-form")
      .getByRole("button", { name: "Créer un compte", exact: true })
      .click();
    await expect(p.getByRole("status")).toContainText("lien de confirmation");
    const users = await admin.auth.admin.listUsers();
    const user = users.data.users.find((u) => u.email === emails[index]);
    expect(user).toBeTruthy();
    ids.push(user!.id);
    let messageId = "";
    await expect
      .poll(async () => {
        const result = await request.get(
          `http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent(`to:${emails[index]}`)}`,
        );
        const json = await result.json();
        messageId = json.messages?.[0]?.ID || "";
        return messageId;
      })
      .not.toBe("");
    const mail = await (
      await request.get(`http://127.0.0.1:55324/api/v1/message/${messageId}`)
    ).json();
    const confirmation = (mail.Text as string).match(
      /https?:\/\/[^\s<>]+\/auth\/v1\/verify[^\s<>]+/,
    )?.[0];
    expect(confirmation).toBeTruthy();
    await p.goto(confirmation!);
    await expect(p.locator("#setup-form")).toBeVisible();
    await p.locator("#setup-form").getByLabel("Nom du foyer").fill(household);
    await p.locator("#setup-form").getByLabel("Votre prénom").fill(index === 0 ? "Owner" : "Joiner");
    await p.locator("#setup-form").getByRole("button").click();
    await expect(p.locator(".household")).toContainText(household);
  };
  try {
    await signup(page, 0, `Foyer A ${suffix}`);
    const context = await browser.newContext();
    contexts.push(context);
    const joiner = await context.newPage();
    await signup(joiner, 1, `Foyer B ${suffix}`);

    // The owner invites the joiner, who already manages Foyer B.
    await page.getByRole("button", { name: "Paramètres", exact: true }).click();
    await expandAllFolds(page);
    await page.locator("#invite-form").getByLabel("Adresse e-mail").fill(emails[1]);
    await page.getByRole("button", { name: "Envoyer l’invitation", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Invitation envoyée");
    let invitationId = "";
    await expect
      .poll(async () => {
        const json = await (
          await request.get(
            `http://127.0.0.1:55324/api/v1/search?query=${encodeURIComponent(`to:${emails[1]}`)}`,
          )
        ).json();
        invitationId = json.messages?.[0]?.ID || "";
        return invitationId;
      })
      .not.toBe("");
    const invitation = await (
      await request.get(`http://127.0.0.1:55324/api/v1/message/${invitationId}`)
    ).json();
    const link = (invitation.Text as string).match(
      /http:\/\/127\.0\.0\.1:\d+\/#invite=[a-f0-9]+/,
    )![0];

    // Opening the link while signed in asks for explicit acceptance.
    await joiner.goto(link);
    await expect(joiner.getByRole("dialog")).toBeVisible();
    await joiner
      .getByRole("dialog")
      .getByLabel("Votre prénom")
      .fill("Joiner");
    await joiner
      .getByRole("dialog")
      .getByRole("button", { name: "Rejoindre un foyer", exact: true })
      .click();
    await expect(joiner.locator(".household")).toContainText(`Foyer A ${suffix}`);

    // The switcher lists both households plus the join action; Foyer A is active.
    const menu = joiner.locator(".household-switcher");
    await menu.locator("summary").click();
    await expect(menu.getByRole("menuitem")).toHaveCount(3);
    await expect(menu.locator('[aria-current="true"]')).toContainText(`Foyer A ${suffix}`);
    await joiner.screenshot({ path: "/tmp/tidykinly-household-menu.png" });

    // Switching back to Foyer B restores its data and survives a reload.
    await menu.getByRole("menuitem", { name: `Foyer B ${suffix}` }).click();
    await expect(joiner.locator(".household")).toContainText(`Foyer B ${suffix}`);
    await joiner.reload();
    await expect(joiner.locator(".household")).toContainText(`Foyer B ${suffix}`);
    await menu.locator("summary").click();
    await menu.getByRole("menuitem", { name: `Foyer A ${suffix}` }).click();
    await expect(joiner.locator(".household")).toContainText(`Foyer A ${suffix}`);

    // The owner's household counts the new member; an owned account cannot
    // create a second household from the menu.
    await page.reload();
    await page.getByRole("button", { name: "Paramètres", exact: true }).click();
    await expandAllFolds(page);
    await expect(page.locator("#fold-family .member")).toHaveCount(2);
    await expect(page.locator(".household-switcher [role=menuitem]")).toHaveText([
      `Foyer A ${suffix}`,
      "Rejoindre un foyer",
    ]);
  } finally {
    for (const c of contexts) await c.close();
    if (ids.length) {
      expect(ids.every((id) => /^[a-f0-9-]{36}$/.test(id))).toBe(true);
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
          input: `delete from private.households where id in (select household_id from private.memberships where user_id in (${ids.map((id) => `'${id}'`).join(",")}));`,
        },
      );
      expect(cleanup.status).toBe(0);
      for (const id of ids)
        expect((await admin.auth.admin.deleteUser(id)).error).toBeNull();
    }
  }
});
