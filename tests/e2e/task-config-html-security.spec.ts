import { test, expect, expandAllFolds } from "./fixtures.ts";
import { createClient } from "@supabase/supabase-js";
import { spawnSync } from "node:child_process";
import type { Locator } from "@playwright/test";

// Browser regression coverage for the stored HTML injection through
// task.configs[roomId].frequencyCount and template preset frequencyCount
// (security report 20261226-174125-1870d0 section 4). The hardened 0.22.3
// SQL chain refuses such writes (tests/task-config-security-database.test.ts),
// so the malformed legacy JSON is seeded directly in the local preproduction
// database, exactly as legacy data would arrive through src/api.ts without
// runtime validation.
const payload =
  '1"><a href="https://evil.example/phish">Click</a><input name="inject" onfocus="alert(1)" data-x="';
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
const adminClient = () =>
  createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
// Injected markup would surface as real elements or event attributes.
const injected = (d: Locator) =>
  d.locator('a[href*="evil.example"], input[name="inject"], [onfocus], [onclick]');

test("stored markup frequencyCount renders inert in the household task editor", async ({
  page,
  connectedHousehold,
}) => {
  test.setTimeout(90000);
  const client = adminClient();
  const login = await client.auth.signInWithPassword({
    email: connectedHousehold.ownerEmail,
    password: connectedHousehold.password,
  });
  expect(login.error).toBeNull();
  const household = (await client.rpc("household_snapshot")).data;
  // Nested configs path: the exact source of the finding. The task keeps its
  // configs through upgrade_task_rooms, so the payload reaches the client.
  // No signOut here: the default global scope would revoke the page session.
  sql(`update private.households set state=jsonb_set(state,'{tasks}',(
    select jsonb_agg(case when t->>'id'='vacuum' then jsonb_set(t,'{configs}',
      jsonb_build_object('living',jsonb_build_object('minutes',10,'difficulty',2,'factor',3,
        'frequencyDays',2.3333333333333335,'frequencyMode','weekly',
        'frequencyCount',to_jsonb('${payload}'::text))))
    else t end) from jsonb_array_elements(state->'tasks') t
  )) where id='${household.householdId}';`);

  await page.reload();
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  await page.locator("[data-edit-task=vacuum]").click();
  const d = page.getByRole("dialog");
  // No injected link, input or event attribute anywhere in the editor.
  await expect(injected(d)).toHaveCount(0);
  // The payload survives only as inert attribute text, uncoerced, in the
  // bulk fields (which copy the first stored config) and the living room.
  await expect(d.locator("[name=bulk-frequencyCount]")).toHaveAttribute("value", payload);
  await expect(d.locator("[name=room-living-frequencyCount]")).toHaveAttribute("value", payload);

  // Dynamic path: toggling a room re-renders its config through innerHTML in
  // bindConfigForm; the re-render reads form values and stays inert. The room
  // config lives in a collapsed <details>, opened through its summary.
  await d.locator("[name=taskRooms][value=bedroom]").check();
  await d.locator("[data-room-config=bedroom] summary").click();
  await expect(d.locator("[name=room-bedroom-frequencyCount]")).toBeVisible();
  await expect(injected(d)).toHaveCount(0);
  await d.locator("[name=taskRooms][value=bedroom]").uncheck();
  await expect(injected(d)).toHaveCount(0);
});

test("stored markup template preset renders inert in the template editor", async ({
  page,
  connectedHousehold,
}) => {
  test.setTimeout(90000);
  const client = adminClient();
  const login = await client.auth.signInWithPassword({
    email: connectedHousehold.ownerEmail,
    password: connectedHousehold.password,
  });
  expect(login.error).toBeNull();
  const userId = login.data.user!.id;
  const templateId = `html-injection-probe-${test.info().project.name}`;
  try {
    // Isolate parallel desktop/mobile workers and clean only our own stale probe.
    sql(`delete from private.task_templates where id='${templateId}';`);
    sql(`insert into private.site_administrators values('${userId}') on conflict do nothing;`);
    sql(`insert into private.task_templates(id,definition) values('${templateId}',jsonb_build_object(
      'id','${templateId}','name',jsonb_build_object('fr','Modèle sonde','en','Probe template'),
      'presets',jsonb_build_object('bedroom',jsonb_build_object('minutes',10,'difficulty',2,'factor',3,
        'frequencyDays',2.3333333333333335,'frequencyMode','weekly',
        'frequencyCount',to_jsonb('${payload}'::text))),
      'published',true,'isDefault',false,'archived',false,'revision',1
    ));`);
    await page.reload();
    await page.locator("[data-admin-toggle]").click();
    await page.locator(`[data-edit-template="${templateId}"]`).click();
    const d = page.getByRole("dialog");
    await expect(injected(d)).toHaveCount(0);
    // Bulk fields copy the first preset; the bedroom type renders its preset.
    await expect(d.locator("[name=bulk-frequencyCount]")).toHaveAttribute("value", payload);
    const perType = d.locator("[name=type-bedroom-frequencyCount]");
    if ((await perType.count()) > 0) {
      await expect(perType).toHaveAttribute("value", payload);
    }
    await expect(injected(d)).toHaveCount(0);
  } finally {
    sql(`delete from private.task_templates where id='${templateId}';`);
    sql(`delete from private.site_administrators where user_id='${userId}';`);
    // Local scope only: the default global scope would revoke the page session.
    await client.auth.signOut({ scope: "local" });
  }
});

test("legitimate numeric cadence survives save and reload", async ({ page }) => {
  test.setTimeout(90000);
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  await page.locator("[data-edit-task=vacuum]").click();
  const d = page.getByRole("dialog");
  await d.locator("[name=bulk-frequencyMode]").selectOption("weekly");
  await d.locator("[name=bulk-frequencyCount]").fill("3");
  await d.locator("[data-apply-group]").click();
  await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();

  await page.reload();
  await page.locator("[data-page=settings]").click();
  await expandAllFolds(page);
  await page.locator("[data-edit-task=vacuum]").click();
  await expect(d.locator("[name=bulk-frequencyMode]")).toHaveValue("weekly");
  await expect(d.locator("[name=bulk-frequencyCount]")).toHaveValue("3");
  await d.locator("[data-room-config=living] summary").click();
  await expect(d.locator("[name=room-living-frequencyMode]")).toHaveValue("weekly");
  await expect(d.locator("[name=room-living-frequencyCount]")).toHaveValue("3");
  await d.locator("[data-room-config=bedroom] summary").click();
  await expect(d.locator("[name=room-bedroom-frequencyCount]")).toHaveValue("3");
});

test("template preset cadence survives save, import and reload", async ({
  page,
  connectedHousehold,
}) => {
  test.setTimeout(90000);
  const client = adminClient();
  const login = await client.auth.signInWithPassword({
    email: connectedHousehold.ownerEmail,
    password: connectedHousehold.password,
  });
  expect(login.error).toBeNull();
  const userId = login.data.user!.id;
  const probeName = `Cadence probe template ${test.info().project.name}`;
  let modelId = "";
  try {
    // Remove only this project's stale probe before saving anew.
    sql(`delete from private.task_templates where definition->'name'->>'en'='${probeName}';`);
    sql(`insert into private.site_administrators values('${userId}') on conflict do nothing;`);
    await page.reload();
    await page.locator("[data-admin-toggle]").click();
    await page.locator('[data-edit-template=""]').click();
    const d = page.getByRole("dialog");
    await d.locator("[name=fr]").fill("Modèle cadence sonde");
    await d.locator("[name=en]").fill(probeName);
    await d.locator("[name=bulk-frequencyMode]").selectOption("weekly");
    await d.locator("[name=bulk-frequencyCount]").fill("3");
    // Presets apply to rooms through their type; use a type present in the
    // seeded household so the import maps the preset to a real room.
    const household = (await client.rpc("household_snapshot")).data;
    const roomType = household.rooms.find((room: any) => room.type)?.type || "custom";
    await d.locator(`[name=templateTypes][value=${roomType}]`).check();
    // The per-type config renders inside a collapsed <details>; open it
    // through its summary before editing, as for household room configs.
    await d.locator(`[data-type-config=${roomType}] summary`).click();
    const perType = d.locator(`[name=type-${roomType}-frequencyCount]`);
    if ((await perType.count()) > 0) {
      await perType.fill("3");
      await d.locator(`[name=type-${roomType}-frequencyMode]`).selectOption("weekly");
    }
    await d.locator("[name=published]").check();
    await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(d).not.toBeVisible();
    const model = (
      await client.rpc("task_catalog", { action: "list", payload: {} })
    ).data.templates.find((x: any) => x.name.en === probeName);
    expect(model).toBeTruthy();
    modelId = model.id;
    expect(model.presets[roomType].frequencyCount).toBe(3);

    // Import from the household task picker, save the copy, reload.
    await page.locator("[data-admin-toggle]").click();
    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator("#add-task-button").click();
    await page.locator(`[data-import-template="${modelId}"]`).click();
    await expect(
      d.getByRole("heading", { name: "Modifier la tâche", exact: true }),
    ).toBeVisible();
    await d.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(d).not.toBeVisible();

    await page.reload();
    const stored = (await client.rpc("household_snapshot")).data;
    const imported = stored.tasks.find((x: any) => x.originTemplateId === modelId);
    expect(imported).toBeTruthy();
    const config = Object.values(imported.configs || {})[0] as any;
    expect(config.frequencyCount).toBe(3);
    expect(config.frequencyMode).toBe("weekly");

    await page.locator("[data-page=settings]").click();
    await expandAllFolds(page);
    await page.locator(`[data-edit-task="${imported.id}"]`).click();
    await expect(d.locator("[name=bulk-frequencyMode]")).toHaveValue("weekly");
    await expect(d.locator("[name=bulk-frequencyCount]")).toHaveValue("3");
  } finally {
    sql(`delete from private.task_templates where definition->'name'->>'en'='${probeName}';`);
    sql(`delete from private.site_administrators where user_id='${userId}';`);
    // Local scope only: the default global scope would revoke the page session.
    await client.auth.signOut({ scope: "local" });
  }
});
