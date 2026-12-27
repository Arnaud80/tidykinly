import { test, expect, signIn, expandAllFolds } from "./fixtures.ts";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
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
for (const lang of ["fr", "en"] as const) {
  const en = lang === "en";
  test(`${lang}: room-first selection, automatic totals, correction and cancellation`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
  }) => {
    if (en) await page.locator("#language").click();
    await expect(page.locator(".room-action")).toHaveCount(0);
    await page.locator('[data-room="living"] .cleanliness-room-name strong').click();
    await expect(page.locator("#room-details-living")).toBeVisible();
    const taskAction = page.locator("#room-details-living .task-action-card").first();
    await expect(taskAction).toBeVisible();
    expect(await taskAction.evaluate((element) => element.tagName)).toBe("BUTTON");
    await expect(taskAction).toContainText("%");
    await expect(page.locator("#room-details-living")).toContainText(
      en ? "Due date" : "Échéance",
    );
    await expect(page.locator("#room-details-living .execution-need")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.locator("#room-details-living [data-task=vacuum] .task-copy").click();
    const d = page.getByRole("dialog");
    await expect(d.locator("[name=rooms]:checked")).toHaveCount(1);
    await expect(d.locator("#point-preview")).toHaveText(
      en ? "15 points" : "15 points",
    );
    await d.locator("[data-select-all]").click();
    await expect(d.locator("[name=rooms]:checked")).toHaveCount(2);
    await expect(d.locator("#duration-preview")).toHaveText("20 min");
    await expect(d.locator("#point-preview")).toHaveText("30 points");
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await page
      .getByRole("button", { name: en ? "History" : "Historique", exact: true })
      .click();
    await page.locator("[data-correct-completion]").click();
    await d.locator("[name=rooms][value=bedroom]").uncheck();
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await expect(page.locator(".history-entry .points")).toHaveText("15 pts");
  });
  test(`${lang}: compact settings, bounded sliders, grouped changes and individual override`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
  }) => {
    if (en) await page.locator("#language").click();
    await page
      .getByRole("button", {
        name: en ? "Settings" : "Paramètres",
        exact: true,
      })
      .click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    const d = page.getByRole("dialog");
    await expect(d.locator("details[open]")).toHaveCount(0);
    const slider = d.locator("[name=bulk-difficulty]");
    await expect(slider).toHaveAccessibleDescription(en ? /Easy .*Moderate .*Hard/ : /Facile .*Moyen .*Difficile/);
    await expect(d.locator(".rating-control + #bulk-effort-help")).toBeVisible();
    await slider.focus();
    await page.keyboard.press("End");
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("3");
    await d.locator("[name=bulk-minutes]").fill("12");
    await d.locator("[data-apply-group]").click();
    await d.locator("[data-room-config=living] summary").click();
    await d.locator("[name=room-living-minutes]").fill("7");
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await page.reload();
    await page
      .getByRole("button", {
        name: en ? "Settings" : "Paramètres",
        exact: true,
      })
      .click();
    await expandAllFolds(page);
    await page.locator("[data-edit-task=vacuum]").click();
    await d.locator("[data-room-config=living] summary").click();
    await expect(d.locator("[name=room-living-minutes]")).toHaveValue("7");
    await expect(d.locator("[name=room-living-difficulty]")).toHaveValue("3");
    await page.keyboard.press("Escape");
    await page
      .getByRole("button", { name: en ? "Tasks" : "Tâches", exact: true })
      .click();
    await page.locator("[data-task=vacuum]").click();
    await d.locator("[data-select-all]").click();
    await expect(d.locator("#point-preview")).toHaveText("29 points");
    await expect(page.locator("body")).not.toHaveJSProperty("scrollWidth", 0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `/tmp/tidykinly-completion-${lang}-${page.viewportSize()!.width}.png`,
    });
  });
  test(`${lang}: catalog copy, private task, repeated/custom rooms and archival`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
  }) => {
    if (en) await page.locator("#language").click();
    await page
      .getByRole("button", {
        name: en ? "Settings" : "Paramètres",
        exact: true,
      })
      .click();
    await page.locator("#add-task-button").click();
    await page.locator("[data-import-template=windows]").click();
    const d = page.getByRole("dialog");
    await expect(
      d.getByRole("heading", {
        name: en ? "Edit task" : "Modifier la tâche",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      d.getByRole("button", {
        name: en ? "Confirm assignments" : "Confirmer les associations",
        exact: true,
      }),
    ).toHaveCount(0);
    await page.screenshot({
      path: `/tmp/tidykinly-import-edit-${lang}-${page.viewportSize()!.width}.png`,
    });
    await d.locator("[name=taskName]").fill("Unsaved edit");
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-import-template=windows]")).toBeDisabled();
    await page.reload();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await expect(page.locator("[data-import-template=windows]")).toBeDisabled();
    await expect(page.locator(".catalog-list")).not.toContainText(
      "Unsaved edit",
    );
    await page.locator("#add-task-button").click();
    await page.locator('[data-edit-task=""]').click();
    await d
      .locator("[name=taskName]")
      .fill(en ? "Private task" : "Tâche privée");
    await d.locator("[name=taskRooms][value=living]").check();
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await page.locator('[data-edit-room=""]').click();
    await d.locator("[name=type]").selectOption("bedroom");
    await d.locator("[name=customName]").fill(en ? "Bedroom 2" : "Chambre 2");
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await expect(d.getByRole("heading")).toContainText(
      en ? "Select tasks to assign" : "Sélectionner les tâches à associer",
    );
    await page.screenshot({
      path: `/tmp/tidykinly-room-assignment-${lang}-${page.viewportSize()!.width}.png`,
    });
    expect(await d.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
      true,
    );
    await d
      .getByRole("button", {
        name: en ? "Save" : "Enregistrer",
        exact: true,
      })
      .click();
    await page.locator('[data-edit-room=""]').click();
    await d.locator("[name=type]").selectOption("custom");
    await d.locator("[name=customName]").fill(en ? "Workshop" : "Atelier");
    await d
      .getByRole("button", { name: en ? "Save" : "Enregistrer", exact: true })
      .click();
    await expect(d).toHaveCount(0);
    await expect(page.locator("#room-suggestions-form")).toHaveCount(0);
    await expect(page.locator(".room-setting-row")).toHaveCount(7);
    await page.locator(".room-setting-row").last().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `/tmp/tidykinly-room-saved-no-dialog-${lang}-${page.viewportSize()!.width}.png`,
    });
    const last = page.locator("[data-archive-room]").last();
    await last.click();
    // The design-system confirmation dialog replaces the native prompt.
    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: en ? "Delete" : "Supprimer",
        exact: true,
      })
      .click();
    await expect(page.locator(".room-setting-row")).toHaveCount(6);
  });
}
test("declaration for a child is immediately validated and cancellation removes points", async ({
  page,
}) => {
  await page.locator("[data-page=tasks]").click();
  await page.locator("[data-task=vacuum]").first().click();
  const d = page.getByRole("dialog");
  await d.locator("[data-select-all]").click();
  await d.locator("[name=performer]").selectOption({ label: "Léa" });
  await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.getByRole("button", { name: "Historique", exact: true }).click();
  // The declaration is performed by Léa: show the whole household history.
  await page.locator("#history-member").selectOption("all");
  await expect(page.locator(".history-entry")).toContainText("Validée");
  await page.locator("[data-status=cancelled]").click();
  await expect(page.locator(".history-entry")).toContainText("Annulée");
});
test("administrator publishes a template and defaults, household copies remain independent", async ({
  page,
  connectedHousehold,
}) => {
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
  const userId = login.data.user!.id;
  sql(`insert into private.site_administrators values('${userId}');`);
  await page.reload();
  await page.locator("[data-admin-toggle]").click();
  await page.locator('[data-edit-template=""]').click();
  const d = page.getByRole("dialog");
  await d.locator("[name=fr]").fill("Modèle de recette");
  await d.locator("[name=en]").fill("Acceptance template");
  await d.locator("[name=templateTypes][value=bedroom]").check();
  await d.locator("[name=published]").check();
  await d.locator("[name=isDefault]").check();
  await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(d).not.toBeVisible();
  const model = (
    await client.rpc("task_catalog", { action: "list", payload: {} })
  ).data.templates.find((x: any) => x.name.en === "Acceptance template");
  try {
    await page.locator("[data-admin-toggle]").click();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("#add-task-button").click();
    await page.locator(`[data-import-template="${model.id}"]`).click();
    await expect(
      d.getByRole("heading", { name: "Modifier la tâche", exact: true }),
    ).toBeVisible();
    await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await page.locator("[data-admin-toggle]").click();
    await page.locator(`[data-edit-template="${model.id}"]`).click();
    await d.locator("[name=fr]").fill("Modèle renommé");
    await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(d).not.toBeVisible();
    const household = (await client.rpc("household_snapshot")).data;
    expect(
      household.tasks.find((x: any) => x.originTemplateId === model.id).name.fr,
    ).toBe("Modèle de recette");
  } finally {
    sql(`delete from private.task_templates where id='${model.id}';`);
    await client.auth.signOut();
  }
});
test("security-review copy allows import and is cleared by an explicit save", async ({
  page,
  connectedHousehold,
}) => {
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
  try {
    const initial = (await client.rpc("household_snapshot")).data;
    sql(`update private.households h set state=jsonb_set(h.state,'{tasks}',(
      select jsonb_agg(case when t->>'id'='vacuum' then t||'{"originTemplateId":"windows","suggestedPresets":"bad","icon":"❌","securityReview":true,"needsReview":true}'::jsonb else t end)
      from jsonb_array_elements(h.state->'tasks') t)) where h.id='${initial.householdId}'`);
    await page.reload();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("#add-task-button").click();
    const importButton = page.locator("[data-import-template=windows]");
    await expect(importButton).toBeEnabled();
    await importButton.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("[name=taskName]")).toHaveValue("Nettoyer les vitres");
    await dialog.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(dialog).not.toBeVisible();

    await expandAllFolds(page);
    await expect(page.locator(".catalog-list")).toContainText("Réglages migrés : à vérifier");
    await page.locator("[data-edit-task=vacuum]").click();
    await dialog.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(dialog).not.toBeVisible();
    const after = (await client.rpc("household_snapshot")).data;
    const reviewed = after.tasks.find((task: any) => task.id === "vacuum");
    expect(reviewed.originTemplateId).toBeUndefined();
    expect(reviewed.suggestedPresets).toBeUndefined();
    expect(reviewed.icon).toBeUndefined();
    expect(reviewed.securityReview).toBeUndefined();
    expect(reviewed.needsReview).toBe(false);
    expect(after.tasks.some((task: any) =>
      task.id !== "vacuum" && !task.securityReview && task.originTemplateId === "windows",
    )).toBe(true);
  } finally {
    await client.auth.signOut();
  }
});

test("unauthorized adults can read catalogs but cannot configure rooms or tasks", async ({
  page,
  connectedHousehold,
}) => {
  await page
    .getByRole("button", { name: "Se déconnecter", exact: true })
    .click();
  await signIn(
    page,
    connectedHousehold.adultEmail,
    connectedHousehold.password,
  );
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  await expect(
    page.locator(
      "#add-task-button,[data-edit-task],[data-edit-room],[data-import-template],[data-edit-template],[data-edit-room-type],[data-toggle-room-type]",
    ),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Catalogue commun", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Tâches du foyer", exact: true }),
  ).toBeVisible();
});
test("concurrent room additions enforce a household-wide twenty-room limit", async ({
  connectedHousehold,
}) => {
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const clients = [
    createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
      options,
    ),
    createClient(
      process.env.VITE_SUPABASE_URL!,
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
      options,
    ),
  ];
  for (const [i, c] of clients.entries()) {
    const result = await c.auth.signInWithPassword({
      email: i ? connectedHousehold.adultEmail : connectedHousehold.ownerEmail,
      password: connectedHousehold.password,
    });
    expect(result.error).toBeNull();
    if (i)
      sql(
        `update private.memberships set can_configure=true where user_id='${result.data.user!.id}';`,
      );
  }
  try {
    for (let i = 0; i < 14; i++)
      expect(
        (
          await clients[0].rpc("household_action", {
            action: "room-save",
            payload: { type: "bedroom", customName: "Extra " + i },
          })
        ).error,
      ).toBeNull();
    const results = await Promise.all(
      clients.map((c) =>
        c.rpc("household_action", {
          action: "room-save",
          payload: { type: "garage", customName: "" },
        }),
      ),
    );
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    expect(results.find((r) => r.error)?.error?.message).toContain(
      "room_limit",
    );
    const snapshot = (await clients[0].rpc("household_snapshot")).data;
    expect(snapshot.rooms.filter((r: any) => !r.archived)).toHaveLength(20);
  } finally {
    for (const c of clients) await c.auth.signOut();
  }
});

test("catalog import retries errors and opens the saved copy after a lost response without duplicating it", async ({
  page,
}) => {
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  const endpoint = "**/rest/v1/rpc/household_action";
  await page.route(endpoint, async (route) => {
    if (route.request().postDataJSON().action !== "task-import")
      return route.continue();
    await route.fulfill({
      status: 503,
      json: { message: "Simulated import failure" },
    });
  });
  await page.locator("#add-task-button").click();
  await page.locator("[data-import-template=windows]").click();
  await expect(page.locator(".notice")).toContainText(
    "Impossible d’enregistrer",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator("[data-import-template=windows]")).toBeEnabled();
  await page.unroute(endpoint);
  await page.route(endpoint, async (route) => {
    if (route.request().postDataJSON().action !== "task-import")
      return route.continue();
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    await route.fulfill({
      status: 503,
      json: { message: "Simulated lost response" },
    });
  });
  await page.locator("#add-task-button").click();
  await page.locator("[data-import-template=windows]").click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Modifier la tâche", exact: true }),
  ).toBeVisible();
  await expect(dialog.locator("[name=taskName]")).toHaveValue(
    "Nettoyer les vitres",
  );
  await page.unroute(endpoint);
  await dialog.locator("[name=taskName]").fill("Vitres adaptées");
  await dialog.locator("[type=submit]").click();
  await expect(
    page
      .locator(".catalog-list")
      .getByRole("heading", { name: /Vitres adaptées/ }),
  ).toHaveCount(1);
  await expect(page.locator("[data-import-template=windows]")).toBeDisabled();
});

for (const lang of ["fr", "en"] as const)
  test(`${lang}: unified task dropdown supports keyboard, dismissal and custom creation`, { tag: lang === 'en' ? '@en-flow' : [] }, async ({
    page,
  }, info) => {
    if (lang === "en") await page.locator("#language").click();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    const trigger = page.getByRole("button", {
      name: lang === "fr" ? "Ajouter une tâche" : "Add a task",
      exact: true,
    });
    await expect(
      page.getByRole("heading", {
        name: lang === "fr" ? "Catalogue commun" : "Shared catalog",
        exact: true,
      }),
    ).toHaveCount(0);
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("End");
    await expect(
      menu.getByRole("menuitem", {
        name:
          lang === "fr"
            ? "Créer une tâche personnalisée"
            : "Create a custom task",
        exact: true,
      }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    const bounds = (await menu.boundingBox())!,
      viewport = page.viewportSize()!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
    await page.screenshot({
      path: `/tmp/tidykinly-add-task-menu-${lang}-${info.project.name}.png`,
    });
    await page.mouse.click(4, 4);
    await expect(menu).toBeHidden();
    await trigger.focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("heading", {
        name:
          lang === "fr"
            ? "Créer une tâche personnalisée"
            : "Create a custom task",
        exact: true,
      }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#add-task-button")).toBeFocused();
  });

for (const language of ["fr", "en"])
  test(`${language}: late invitation refresh preserves the attached task editor`, { tag: language === 'en' ? '@en-flow' : [] }, async ({
    page,
  }) => {
    if (language === "en") await page.locator("#language").click();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/rest/v1/rpc/household_invitation", async (route) => {
      if (route.request().postDataJSON().action !== "list")
        return route.continue();
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    });
    try {
      const requested = page.waitForRequest((request) =>
        request.url().endsWith("/rpc/household_invitation"),
      );
      await page.locator('[data-page="settings"]').click();
      await expandAllFolds(page);
      await requested;
      await page.locator("[data-edit-task=vacuum]").click();
      const editor = page.locator("#task-editor-form");
      const original = await editor.elementHandle();
      const slider = editor.locator("[name=bulk-difficulty]");
      await slider.focus();
      await page.keyboard.press("End");
      await expect(slider).toHaveValue("3");
      await editor.locator("[name=bulk-minutes]").fill("12");
      const response = page.waitForResponse((response) =>
        response.url().endsWith("/rpc/household_invitation"),
      );
      release();
      await (await response).finished();
      // Let the response handler and its rendering microtasks run before checking attachment.
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
      await expect(slider).toHaveValue("3");
      await expect(editor.locator("[name=bulk-minutes]")).toHaveValue("12");
      await editor.locator("[data-apply-group]").click();
      await editor.locator("[type=submit]").click();
      await expect(page.getByRole("dialog")).not.toBeVisible();
      await page.locator("[data-edit-task=vacuum]").click();
      await page.locator("[data-room-config=living] summary").click();
      await expect(page.locator("[name=room-living-difficulty]")).toHaveValue(
        "3",
      );
    } finally {
      release();
    }
  });
