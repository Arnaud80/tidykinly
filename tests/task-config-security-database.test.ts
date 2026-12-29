import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const owner = "11111111-1111-4111-8111-111111111111";
const adult = "22222222-2222-4222-8222-222222222222";
const other = "44444444-4444-4444-8444-444444444444";
const siteAdmin = "33333333-3333-4333-8333-333333333333";
const fix = "supabase/migrations/20261226190000_task_config_security.sql";
const chain = [
  "supabase/schema.sql",
  "supabase/task-rooms.sql",
  "supabase/room-type-catalog.sql",
  "supabase/retire-house-illustrations.sql",
  "supabase/mascot-cleanup.sql",
  "supabase/account-profile.sql",
  "supabase/migrations/20261212120000_task_effort.sql",
  "supabase/migrations/20261212160000_validator_completion_corrections.sql",
  "supabase/migrations/20261213120000_multi_household_membership.sql",
  "supabase/migrations/20261213140000_refusal_reason_notification.sql",
  fix,
  "supabase/migrations/20261212220000_declaration_comfort.sql",
  "supabase/migrations/20261219160000_household_admin_completion.sql",
  "supabase/household-managers.sql",
  "supabase/migrations/20261226105500_household_manager_task_save.sql",
  "supabase/migrations/20261226123000_task_icon_actions.sql",
  "supabase/migrations/20261226143000_single_character_icons.sql",
  fix,
  "supabase/migrations/20261228000000_household_manager_legacy_flag_cleanup.sql",
];
const config = { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 7 };
const cadence = {
  minutes: 10,
  difficulty: 2,
  factor: 0,
  frequencyDays: 1 / 3,
  frequencyMode: "daily",
  frequencyCount: 3,
};

async function setup(db: PGlite, withFix = true) {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, email text);
    insert into auth.users values
      ('${owner}','owner@example.test'),('${adult}','adult@example.test'),
      ('${other}','other@example.test'),('${siteAdmin}','admin@tidykinly.invalid');
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    grant execute on function auth.uid() to authenticated;`);
  for (const file of chain) {
    if (!withFix && file === fix) continue;
    await db.exec(await readFile(file, "utf8"));
  }
  // The public migration pins no account (see CONTRIBUTING.md): designate
  // the fixture site administrator explicitly after applying the schema.
  await db.exec(`insert into private.site_administrators(user_id) values('${siteAdmin}') on conflict do nothing`);
}

async function identity(db: PGlite, id: string) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
}

async function rpc(db: PGlite, action: string, payload: unknown = {}) {
  return (await db.query<{ data: any }>("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;
}

async function catalog(db: PGlite, action = "list", payload: unknown = {}) {
  return (await db.query<{ data: any }>("select public.task_catalog($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;
}

async function snapshot(db: PGlite) {
  return (await db.query<{ data: any }>("select public.household_snapshot() data")).rows[0].data;
}

test("archived mass assignment is reproduced, repaired and blocked idempotently", async () => {
  const db = new PGlite();
  try {
    await setup(db, false);
    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Security home", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    const malicious = {
      ...config,
      archived: "not-boolean",
      icon: "❌",
      originTemplateId: "forged",
      suggestedPresets: { bedroom: config },
    };

    // Pre-fix behavior: the nested values are promoted into the top-level task.
    state = await rpc(db, "task-save", {
      language: "fr",
      name: "Malformed",
      configs: { [roomId]: malicious },
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Malformed").id;
    const injected = state.tasks.find((task: any) => task.id === taskId);
    assert.equal(injected.archived, "not-boolean");
    assert.equal(injected.icon, "❌");
    assert.equal(injected.originTemplateId, "forged");
    await assert.rejects(() => rpc(db, "initialize", { roomId }), /invalid input syntax|boolean/);

    await db.exec("reset role");
    const migration = await readFile(fix, "utf8");
    await db.exec(migration);
    const repaired = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    const repairedTask = repaired.tasks.find((task: any) => task.id === taskId);
    assert.equal(repairedTask.archived, false);
    assert.equal(repairedTask.needsReview, true);
    // Valid top-level values can have an independent legitimate write path.
    // They are preserved and flagged rather than deleted on the mere presence
    // of a suspicious nested copy; invalid values are cleaned in the next test.
    assert.equal(repairedTask.icon, "❌");
    assert.equal(repairedTask.originTemplateId, "forged");
    assert.deepEqual(repairedTask.suggestedPresets, { bedroom: config });
    assert.equal(repairedTask.configs[roomId].archived, undefined);
    assert.equal(repairedTask.configs[roomId].icon, undefined);
    assert.equal(repairedTask.configs[roomId].originTemplateId, undefined);
    assert.equal(repairedTask.configs[roomId].suggestedPresets, undefined);

    await identity(db, owner);
    await rpc(db, "initialize", { roomId });
    await assert.rejects(() => rpc(db, "task-save", {
      language: "fr",
      name: "Malformed again",
      configs: { [roomId]: malicious },
    }), /invalid_task_settings/);

    await db.exec("reset role");
    const beforeState = await db.query("select state from private.households where id=$1", [householdId]);
    const beforeTemplates = await db.query("select id,definition,updated_at from private.task_templates order by id");
    await db.exec("reset role");
    await db.exec(migration);
    const afterState = await db.query("select state from private.households where id=$1", [householdId]);
    const afterTemplates = await db.query("select id,definition,updated_at from private.task_templates order by id");
    assert.deepEqual(afterState.rows, beforeState.rows);
    assert.deepEqual(afterTemplates.rows, beforeTemplates.rows);
  } finally {
    await db.close();
  }
});

test("strict config keys, cadence, nested icon denial and household isolation", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Strict home", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc(db, "room-save", { type: "custom", customName: "Owner private room" });
    const foreignRoomId = state.rooms.find((room: any) => room.customName === "Owner private room").id;
    state = await rpc(db, "task-save", {
      language: "fr",
      name: "Legitimate cadence",
      configs: { [roomId]: cadence },
      icon: "🧹",
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Legitimate cadence").id;
    assert.equal(state.tasks.find((task: any) => task.id === taskId).configs[roomId].frequencyCount, 3);
    assert.equal(state.tasks.find((task: any) => task.id === taskId).configs[roomId].frequencyMode, "daily");
    state = await rpc(db, "task-save", { language: "en", name: "Unassigned", configs: {} });
    assert.equal(state.tasks.find((task: any) => task.name.en === "Unassigned").configs instanceof Object, true);

    const before = await snapshot(db);
    const invalidConfigs = [
      { ...cadence, archived: "not-boolean" },
      { ...cadence, archived: true },
      { ...cadence, icon: "❌" },
      { ...cadence, originTemplateId: "forged" },
      { ...cadence, suggestedPresets: {} },
      { ...cadence, needsReview: false },
      { ...cadence, adhoc: true },
      { ...cadence, roomId, points: 999 },
      { ...cadence, unexpected: true },
      { ...cadence, frequencyMode: "daily", frequencyCount: 2 },
      { ...cadence, frequencyMode: "one-off" },
      { ...cadence, frequencyMode: "daily", frequencyCount: undefined },
      { ...cadence, frequencyCount: "3" },
      { ...cadence, frequencyMode: "sometimes" },
    ];
    for (const [index, invalid] of invalidConfigs.entries()) {
      await assert.rejects(() => rpc(db, "task-save", {
        language: "fr",
        name: `Invalid ${index}`,
        configs: { [roomId]: invalid },
      }), /invalid_task_settings/);
    }
    assert.deepEqual(await snapshot(db), before);

    await db.exec("reset role");
    await db.exec(`insert into private.memberships(id,household_id,user_id,role,can_configure,can_manage)
      values(gen_random_uuid(),'${householdId}','${adult}','adult',true,false)`);
    await identity(db, adult);
    state = await rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Delegated settings",
      configs: { [roomId]: cadence },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧹");
    await assert.rejects(() => rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Nested icon",
      configs: { [roomId]: { ...cadence, icon: "❌" } },
    }), /invalid_task_settings/);
    await assert.rejects(() => rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Top-level icon",
      configs: { [roomId]: cadence },
      icon: "❌",
    }), /forbidden/);

    await db.exec("reset role");
    await db.exec(`update private.memberships set can_manage=true,can_configure=false where user_id='${adult}'`);
    await identity(db, adult);
    state = await rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Manager icon",
      configs: { [roomId]: cadence },
      icon: "👨‍👩‍👧‍👦",
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "👨‍👩‍👧‍👦");
    await assert.rejects(() => rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Manager nested icon",
      configs: { [roomId]: { ...cadence, icon: "❌" } },
    }), /invalid_task_settings/);
    state = await rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Manager omitted icon",
      configs: { [roomId]: cadence },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "👨‍👩‍👧‍👦");

    await identity(db, other);
    const otherState = await rpc(db, "create", { name: "Other home", memberName: "Other" });
    await assert.rejects(() => rpc(db, "task-save", {
      language: "fr",
      name: "Foreign room",
      configs: { [foreignRoomId]: cadence },
    }), /invalid_rooms/);
    assert.deepEqual(await snapshot(db), otherState);
  } finally {
    await db.close();
  }
});

test("icon validation checks the stored grapheme and preserves valid complex emoji", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    const valid = [
      "🛏️", "🛋️", "🖥️", "👍🏽", "1️⃣", "🇫🇷", "🇫",
      "👨‍👩‍👧‍👦", "🏳️‍🌈", "👨🏽‍🚀", "a", "e\u0301",
      "👍" + "\uFE0F".repeat(40),
    ];
    const invalid = [
      "", "   ", "ab", "a\u200Db", "👍🏽👍🏽", "🚀🚀", "1️⃣2️⃣",
      "🇫🇷🇫🇷", "🇫🇷🇫", "👨‍👩‍👧‍👦🚀", "👨‍👩‍👧‍👦👨‍👩‍👧‍👦",
      "\u200D👍", "👍\u200D", "a b", "a\n", "\uFE0F", "\u200D",
      "🏽", "\u20E3", "\u0301", "x".repeat(17), "👍" + "\uFE0F".repeat(50),
    ];
    for (const value of valid) {
      const result = await db.query<{ valid: boolean }>("select private.valid_icon_value(to_jsonb($1::text)) valid", [value]);
      assert.equal(result.rows[0].valid, true, `expected valid icon: ${JSON.stringify(value)}`);
    }
    for (const value of invalid) {
      const result = await db.query<{ valid: boolean }>("select private.valid_icon_value(to_jsonb($1::text)) valid", [value]);
      assert.equal(result.rows[0].valid, false, `expected invalid icon: ${JSON.stringify(value)}`);
    }

    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Icon home", memberName: "Owner" });
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc(db, "task-save", {
      language: "fr",
      name: "Family icon",
      configs: { [roomId]: config },
      icon: "👨‍👩‍👧‍👦",
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Family icon").id;
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "👨‍👩‍👧‍👦");
    for (const icon of ["ab", "🏽", "👍" + "\uFE0F".repeat(50)]) {
      await assert.rejects(() => rpc(db, "task-save", {
        id: taskId,
        language: "fr",
        name: "Invalid icon",
        configs: { [roomId]: config },
        icon,
      }), /invalid_icon/);
    }
    state = await rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Icon preserved",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "👨‍👩‍👧‍👦");
    state = await rpc(db, "task-save", {
      id: taskId, language: "fr", name: "Trimmed icon", configs: { [roomId]: config }, icon: " 🧹 ",
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧹");
    await assert.rejects(() => rpc(db, "room-save", {
      type: "bedroom",
      customName: "Invalid room icon",
      icon: "ab",
    }), /invalid_icon/);
    state = await rpc(db, "room-save", {
      type: "bedroom",
      customName: "Family room",
      icon: "👨‍👩‍👧‍👦",
    });
    assert.equal(state.rooms.find((room: any) => room.customName === "Family room").icon, "👨‍👩‍👧‍👦");

    await identity(db, siteAdmin);
    const template = {
      name: { fr: "Modèle famille", en: "Family template" },
      presets: { bedroom: config },
      published: true,
      isDefault: false,
    };
    await assert.rejects(() => catalog(db, "save", { ...template, icon: "ab" }), /invalid_template/);
    const list = await catalog(db, "save", { ...template, icon: "👨‍👩‍👧‍👦" });
    const model = list.templates.find((entry: any) => entry.name.fr === "Modèle famille");
    assert.equal(model.icon, "👨‍👩‍👧‍👦");

    await db.exec("reset role");
    await assert.rejects(
      () => db.exec("update private.room_type_catalog set icon='ab' where type='custom'"),
      /room_type_catalog_icon_check/,
    );
    await assert.rejects(
      () => db.exec("update private.room_type_catalog set icon=' 🏠 ' where type='custom'"),
      /room_type_catalog_icon_check/,
    );
    await db.exec("update private.room_type_catalog set icon='👨‍👩‍👧‍👦' where type='custom'");
    await db.exec("update private.room_type_catalog set icon='🏠' where type='custom'");

    await identity(db, owner);
    state = await rpc(db, "task-import", {
      templateId: model.id,
      language: "fr",
      name: "Copie famille",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.originTemplateId === model.id).icon, "👨‍👩‍👧‍👦");
  } finally {
    await db.close();
  }
});

test("installed bodies, helper privileges and legacy icon path are hardened", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    const bodies = await db.query<{ proname: string; definition: string }>(
      `select p.proname,pg_get_functiondef(p.oid) definition
       from pg_proc p join pg_namespace n on n.oid=p.pronamespace
       where n.nspname='private' and p.proname in
       ('action','action_v1','action_rooms_base','catalog_action','catalog_action_rooms_base')`,
    );
    assert.deepEqual(bodies.rows.map((row) => row.proname).sort(), [
      "action", "action_rooms_base", "action_v1", "catalog_action", "catalog_action_rooms_base",
    ]);
    for (const row of bodies.rows) {
      assert.doesNotMatch(row.definition, /->>'archived'\)::boolean/, row.proname);
      assert.doesNotMatch(row.definition, /t=\(?cfg\|\|/, row.proname);
      assert.doesNotMatch(row.definition, /length\(trim\(payload->>'icon'\)\) not between 1 and 16/, row.proname);
      assert.doesNotMatch(row.definition, /length\(regexp_replace\(trim\(payload->>'icon'\)/, row.proname);
      assert.doesNotMatch(row.definition, /cfg=t->'configs'->rid/, row.proname);
      assert.doesNotMatch(row.definition, /private\.valid_task_config\(cfg\) or not exists/, row.proname);
    }
    const base = bodies.rows.find((row) => row.proname === "action_rooms_base");
    assert.match(base.definition, /private\.read_task_config\(t->'configs'->rid\)/);
    assert.match(base.definition, /private\.valid_task_config\(cfg\)/);

    await identity(db, owner);
    for (const fn of [
      "archived_flag", "task_config_fields", "valid_icon_value", "valid_task_cadence",
      "valid_task_config", "normalize_task_config", "read_task_config", "repair_task_security_state",
    ]) {
      await assert.rejects(
        () => db.query(`select private.${fn}($1::jsonb)`, [fn === "archived_flag" ? "true" : "{}"]),
        /permission denied/,
        fn,
      );
    }

    const state = await rpc(db, "create", { name: "Legacy security", memberName: "Owner" });
    const roomId = state.rooms[0].id;
    await db.exec("reset role; begin");
    await db.exec(`select set_config('request.jwt.claim.sub','${owner}',false)`);
    await assert.rejects(
      () => db.query("select private.action_v1('task-save',$1::jsonb)", [JSON.stringify({
        language: "fr", name: "Legacy invalid icon", roomIds: [roomId],
        difficulty: 2, minutes: 10, factor: 3, frequencyDays: 7, icon: "ab",
      })]),
      /invalid_icon/,
    );
    await db.exec("rollback");
  } finally {
    await db.close();
  }
});

test("repair runs before the historical declaration backfill and preserves legitimate state", async () => {
  const db = new PGlite();
  try {
    // Build the vulnerable chain only through the migrations preceding the
    // declaration-comfort backfill, then create and corrupt a real household.
    await db.exec(`create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key, email text);
      insert into auth.users values('${owner}','owner@example.test');
      create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    for (const file of chain.slice(0, chain.indexOf(fix))) {
      await db.exec(await readFile(file, "utf8"));
    }
    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Repair before backfill", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc(db, "task-save", {
      language: "fr", name: "Keep legitimate fields",
      configs: { [roomId]: config }, icon: "🧹",
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Keep legitimate fields").id;
    const beforeCompletions = state.completions;

    await db.exec("reset role");
    // Patch by task id so the fixture does not depend on room UUID ordering.
    await db.exec(`update private.households set state=(
      select jsonb_set(h.state,'{tasks}',jsonb_agg(
        case when t->>'id'='${taskId}' then
          jsonb_set(jsonb_set(jsonb_set(t,'{archived}','"not-boolean"'::jsonb),'{icon}','"🧹"'::jsonb),'{configs}',(
            select jsonb_object_agg(key,jsonb_set(value,'{archived}','"nested-bad"'::jsonb))
            from jsonb_each(t->'configs')
          ))
        else t end
      )) from private.households h,jsonb_array_elements(h.state->'tasks') t
      where h.id='${householdId}' group by h.state
    ) where id='${householdId}'`);

    // Apply the same two passes as scripts/preprod-local.mjs. The first pass
    // must make the historical backfill safe; the second restores strict bodies.
    for (const file of chain.slice(chain.indexOf(fix))) {
      await db.exec(await readFile(file, "utf8"));
    }
    const repaired = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    const task = repaired.tasks.find((entry: any) => entry.id === taskId);
    assert.equal(task.archived, false);
    assert.equal(task.needsReview, true);
    assert.equal(task.icon, "🧹");
    assert.equal(task.configs[roomId].archived, undefined);
    assert.equal(task.configs[roomId].frequencyDays, 7);
    assert.equal(task.configs[roomId].factor, 3);
    assert.deepEqual(repaired.completions, beforeCompletions);

    await identity(db, owner);
    await rpc(db, "initialize", { roomId });
    const declared = await rpc(db, "declare", {
      requestId: "post-repair-declaration", taskId, performerId: state.currentMemberId,
      roomIds: [roomId], performedAt: new Date(Date.now() - 60000).toISOString(),
    });
    assert.equal(declared.completions.at(-1).taskId, taskId);
  } finally {
    await db.close();
  }
});

test("repair preserves independent metadata and removes non-contract promoted keys", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await db.exec("reset role");
    const input = {
      tasks: [
        {
          id: "legitimate-import", name: { fr: "Import légitime" }, roomIds: ["room"],
          configs: { room: { ...config, archived: true, icon: "❌", originTemplateId: "nested", suggestedPresets: {}, roomId: "nested", points: 999, arbitrary: "nested" } },
          archived: true, icon: "🧹", originTemplateId: "template", suggestedPresets: { bedroom: config },
          roomId: "promoted", points: 999, arbitrary: "promoted",
        },
        {
          id: "recurring-adhoc", name: { fr: "Tâche récurrente" }, roomIds: ["room"],
          configs: { room: { ...config, adhoc: true } }, adhoc: true,
        },
        {
          id: "legitimate-adhoc", name: { fr: "Tâche ponctuelle" }, roomIds: ["room"],
          configs: { room: { ...config, frequencyDays: null } }, adhoc: true,
        },
        {
          id: "padded-icon", name: { fr: "Icône avec espaces" }, roomIds: ["room"],
          configs: { room: config }, icon: " 🧹 ",
        },
        {
          id: "scalar-adhoc", name: { fr: "Configuration scalaire" }, roomIds: ["room"],
          configs: null, adhoc: true,
        },
        {
          id: "invalid-metadata", name: { fr: "Métadonnées invalides" }, roomIds: ["room"],
          configs: { room: config }, archived: "bad", icon: "ab", originTemplateId: {},
          suggestedPresets: "bad", adhoc: "bad", needsReview: "bad",
        },
      ], rooms: [{ id: "room", type: "bedroom", icon: " 🛏️ " }], completions: [{ id: "historical", points: 42 }],
    };
    const repaired = (await db.query<{ state: any }>(
      "select private.repair_task_security_state($1::jsonb) state", [JSON.stringify(input)],
    )).rows[0].state;
    const legitimate = repaired.tasks.find((task: any) => task.id === "legitimate-import");
    assert.equal(legitimate.archived, true);
    assert.equal(legitimate.icon, "🧹");
    assert.equal(legitimate.originTemplateId, "template");
    assert.deepEqual(legitimate.suggestedPresets, { bedroom: config });
    assert.equal(legitimate.needsReview, true);
    assert.equal(legitimate.roomId, undefined);
    assert.equal(legitimate.points, undefined);
    assert.equal(legitimate.arbitrary, undefined);
    assert.equal(legitimate.configs.room.archived, undefined);
    assert.equal(legitimate.configs.room.icon, undefined);
    assert.equal(legitimate.configs.room.originTemplateId, undefined);
    assert.equal(legitimate.configs.room.roomId, undefined);
    assert.equal(legitimate.configs.room.points, undefined);
    assert.equal(legitimate.configs.room.arbitrary, undefined);

    const recurring = repaired.tasks.find((task: any) => task.id === "recurring-adhoc");
    assert.equal(recurring.adhoc, undefined);
    assert.equal(recurring.needsReview, true);
    const adhoc = repaired.tasks.find((task: any) => task.id === "legitimate-adhoc");
    assert.equal(adhoc.adhoc, true);
    assert.equal(adhoc.needsReview, undefined);
    const scalar = repaired.tasks.find((task: any) => task.id === "scalar-adhoc");
    assert.equal(scalar.configs, null);
    assert.equal(scalar.adhoc, true);
    assert.equal(scalar.needsReview, true);
    const padded = repaired.tasks.find((task: any) => task.id === "padded-icon");
    assert.equal(padded.icon, "🧹");
    assert.equal(padded.needsReview, true);
    assert.equal(padded.securityReview, undefined);
    assert.equal(repaired.rooms[0].icon, "🛏️");

    const invalid = repaired.tasks.find((task: any) => task.id === "invalid-metadata");
    assert.equal(invalid.archived, false);
    assert.equal(invalid.icon, undefined);
    assert.equal(invalid.originTemplateId, undefined);
    assert.equal(invalid.suggestedPresets, undefined);
    assert.equal(invalid.adhoc, undefined);
    assert.equal(invalid.needsReview, true);
    assert.deepEqual(repaired.completions, input.completions);
  } finally {
    await db.close();
  }
});

test("declaration reads are compatible without rewriting stored configs or history", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Read compatibility", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    const performerId = state.currentMemberId;
    const cases: Record<string, any> = {
      "old-difficulty": { minutes: 10, difficulty: 4, factor: 3, frequencyDays: 7 },
      "bad-minutes": { minutes: "10", difficulty: 2, factor: 3, frequencyDays: 7 },
      "bad-frequency": { minutes: 10, difficulty: 2, factor: 3, frequencyDays: "7" },
      "huge-minutes": { minutes: "9".repeat(1000), difficulty: 2, factor: 3, frequencyDays: 7 },
      "null-config": null,
      "array-config": [],
      valid: config,
    };
    const taskIds: Record<string, string> = {};
    for (const name of Object.keys(cases)) {
      state = await rpc(db, "task-save", {
        language: "fr", name, configs: { [roomId]: config },
      });
      taskIds[name] = state.tasks.find((task: any) => task.name.fr === name).id;
    }
    // Establish a real historical completion before corrupting the fixtures.
    state = await rpc(db, "declare", {
      requestId: "history-before-repair", taskId: taskIds.valid, performerId,
      roomIds: [roomId], performedAt: new Date(Date.now() - 120000).toISOString(),
    });
    const history = structuredClone(state.completions);
    await db.exec("reset role");
    for (const [name, cfg] of Object.entries(cases)) {
      if (name === "valid") continue;
      await db.query(`update private.households h set state=jsonb_set(h.state,'{tasks}',(
        select jsonb_agg(case when t->>'id'=$1 then jsonb_set(t,'{configs}',$2::jsonb) else t end)
        from jsonb_array_elements(h.state->'tasks') t)) where h.id=$3`,
      [taskIds[name], JSON.stringify({ [roomId]: cfg }), householdId]);
    }
    await db.exec(await readFile(fix, "utf8"));
    const stored = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    for (const [name, cfg] of Object.entries(cases)) {
      if (name === "valid") continue;
      const task = stored.tasks.find((entry: any) => entry.id === taskIds[name]);
      assert.deepEqual(task.configs[roomId], cfg, name);
      assert.equal(task.needsReview, true, name);
    }

    await identity(db, owner);
    let index = 0;
    for (const name of Object.keys(cases)) {
      const payload = {
        requestId: `read-${name}`, taskId: taskIds[name], performerId,
        roomIds: [roomId], performedAt: new Date(Date.now() - 60000 - (++index) * 1000).toISOString(),
        confirmDuplicate: true,
      };
      if (name === "null-config" || name === "array-config" || name === "huge-minutes") {
        await assert.rejects(() => rpc(db, "declare", payload), /invalid_task_settings/, name);
      } else {
        const declared = await rpc(db, "declare", payload);
        const completion = declared.completions.at(-1);
        assert.equal(completion.taskId, taskIds[name], name);
        if (name === "old-difficulty") assert.equal(completion.roomDetails[0].difficulty, 2);
        if (name === "bad-minutes") assert.equal(completion.roomDetails[0].minutes, 10);
        if (name === "bad-frequency") assert.equal(completion.roomDetails[0].frequencyDays, 7);
      }
    }
    await db.exec("reset role");
    const after = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    assert.deepEqual(after.completions.slice(0, history.length), history);
    for (const [name, cfg] of Object.entries(cases)) {
      if (name === "valid") continue;
      assert.deepEqual(after.tasks.find((task: any) => task.id === taskIds[name]).configs[roomId], cfg, name);
    }
  } finally {
    await db.close();
  }
});

test("catalog icons are repaired before rooms and replay leaves unchanged rows untouched", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await identity(db, owner);
    const state = await rpc(db, "create", { name: "Catalog ordering", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    await db.exec("reset role");
    await db.exec("alter table private.room_type_catalog drop constraint if exists room_type_catalog_icon_check");
    await db.exec("update private.room_type_catalog set icon='ab' where type='bedroom'");
    await db.query(`update private.households h set state=jsonb_set(h.state,'{rooms}',(
      select jsonb_agg(case when r->>'id'=$1 then jsonb_set(r,'{icon}','"ab"'::jsonb) else r end)
      from jsonb_array_elements(h.state->'rooms') r)) where h.id=$2`, [roomId, householdId]);
    const migration = await readFile(fix, "utf8");
    await db.exec(migration);
    const catalogIcon = (await db.query("select icon from private.room_type_catalog where type='bedroom'")).rows[0].icon;
    const repaired = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    assert.equal(catalogIcon, "🏠");
    assert.equal(repaired.rooms.find((room: any) => room.id === roomId).icon, "🏠");
    const before = (await db.query("select xmin::text as xmin,state from private.households where id=$1", [householdId])).rows[0];
    await db.exec(migration);
    const after = (await db.query("select xmin::text as xmin,state from private.households where id=$1", [householdId])).rows[0];
    assert.deepEqual(after, before);
  } finally {
    await db.close();
  }
});

test("local bootstrap applies the security migration on both sides of historical replacements", async () => {
  const db = new PGlite();
  try {
    const toml = await readFile("supabase/config.toml", "utf8");
    const line = toml.split("\n").find((entry) => entry.startsWith("sql_paths = "));
    assert.ok(line);
    const files = JSON.parse(line.slice("sql_paths = ".length)).map((file: string) =>
      "supabase/" + file.replace(/^\.\//, ""),
    );
    const declaration = "supabase/migrations/20261212220000_declaration_comfort.sql";
    const singleIcon = "supabase/migrations/20261226143000_single_character_icons.sql";
    const languageDefault = "supabase/migrations/20261227223000_notification_language_default.sql";
    const cleanup = "supabase/migrations/20261228000000_household_manager_legacy_flag_cleanup.sql";
    const push = "supabase/migrations/20261229000000_notifications_push.sql";
    assert.equal(files.filter((file: string) => file === fix).length, 2);
    assert.equal(files.at(-1), push);
    assert.ok(files.indexOf(cleanup) > files.indexOf(languageDefault));
    assert.ok(files.indexOf(push) > files.indexOf(cleanup));
    assert.ok(files.indexOf(fix) < files.indexOf(declaration));
    assert.ok(files.lastIndexOf(fix) > files.indexOf(singleIcon));
    const script = await readFile("scripts/preprod-local.mjs", "utf8");
    const quotedFix = `'migrations/20261226190000_task_config_security.sql'`;
    const quotedLanguageDefault = `'migrations/20261227223000_notification_language_default.sql'`;
    const quotedCleanup = `'migrations/20261228000000_household_manager_legacy_flag_cleanup.sql'`;
    const quotedPush = `'migrations/20261229000000_notifications_push.sql'`;
    assert.equal(script.split(quotedCleanup).length - 1, 1);
    assert.ok(script.indexOf(quotedCleanup) > script.indexOf(quotedLanguageDefault));
    assert.equal(script.split(quotedPush).length - 1, 1);
    assert.ok(script.indexOf(quotedPush) > script.indexOf(quotedCleanup));
    assert.equal(script.split(quotedFix).length - 1, 2);
    assert.ok(script.indexOf(quotedFix) < script.indexOf("'migrations/20261212220000_declaration_comfort.sql'"));
    assert.ok(script.lastIndexOf(quotedFix) > script.indexOf("'migrations/20261226143000_single_character_icons.sql'"));

    await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      insert into auth.users values('${owner}','owner@example.test',now());
      create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    for (const file of files) await db.exec(await readFile(file, "utf8"));
    const bodies = await db.query<{ proname: string; definition: string }>(
      `select p.proname,pg_get_functiondef(p.oid) definition
       from pg_proc p join pg_namespace n on n.oid=p.pronamespace
       where n.nspname='private' and p.prokind='f'`,
    );
    for (const row of bodies.rows) {
      assert.doesNotMatch(row.definition, /->>'archived'\)::boolean/, row.proname);
      assert.doesNotMatch(row.definition, /t=\(?cfg\|\|/, row.proname);
      assert.doesNotMatch(row.definition, /cfg=t->'configs'->rid/, row.proname);
    }
  } finally {
    await db.close();
  }
});

test("security review neutralizes forged origins and an explicit save clears ambiguity", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    await identity(db, siteAdmin);
    const list = await catalog(db, "save", {
      name: { fr: "Modèle origine", en: "Origin template" },
      presets: { bedroom: config }, published: true, isDefault: false, icon: "🧪",
    });
    const template = list.templates.find((model: any) => model.name.fr === "Modèle origine");
    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Origin review", memberName: "Owner" });
    const householdId = state.householdId;
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc(db, "task-save", {
      language: "fr", name: "Forged origin", configs: { [roomId]: config },
    });
    const forgedId = state.tasks.find((task: any) => task.name.fr === "Forged origin").id;
    state = await rpc(db, "task-save", {
      language: "fr", name: "Forged scalar presets", configs: { [roomId]: config },
    });
    const scalarId = state.tasks.find((task: any) => task.name.fr === "Forged scalar presets").id;
    await db.exec("reset role");
    await db.query(`update private.households h set state=jsonb_set(h.state,'{tasks}',(
      select jsonb_agg(case
        when t->>'id'=$1 then jsonb_set(jsonb_set(jsonb_set(t,'{originTemplateId}',$2::jsonb),'{suggestedPresets}',$3::jsonb),'{icon}','"❌"'::jsonb)
        when t->>'id'=$4 then jsonb_set(jsonb_set(jsonb_set(t,'{originTemplateId}',$2::jsonb),'{suggestedPresets}','"bad"'::jsonb),'{icon}','"❌"'::jsonb)
        else t end) from jsonb_array_elements(h.state->'tasks') t)) where h.id=$5`,
    [
      forgedId,
      JSON.stringify(template.id),
      JSON.stringify({ bedroom: { ...config, arbitrary: "nested" } }),
      scalarId,
      householdId,
    ]);
    await db.exec(await readFile(fix, "utf8"));
    const repaired = (await db.query<{ state: any }>("select state from private.households where id=$1", [householdId])).rows[0].state;
    const forged = repaired.tasks.find((task: any) => task.id === forgedId);
    assert.equal(forged.originTemplateId, template.id);
    assert.equal(forged.icon, "❌");
    assert.equal(forged.securityReview, true);
    assert.equal(forged.needsReview, true);
    assert.deepEqual(forged.configs[roomId], config);
    assert.equal(forged.suggestedPresets.bedroom.arbitrary, undefined);
    const scalar = repaired.tasks.find((task: any) => task.id === scalarId);
    assert.equal(scalar.originTemplateId, template.id);
    assert.equal(scalar.icon, "❌");
    assert.equal(scalar.suggestedPresets, undefined);
    assert.equal(scalar.securityReview, true);
    assert.equal(scalar.needsReview, true);
    assert.deepEqual(scalar.configs[roomId], config);

    await identity(db, owner);
    state = await rpc(db, "task-import", {
      templateId: template.id, language: "fr", name: "Legitimate import", configs: { [roomId]: config },
    });
    const legitimate = state.tasks.find((task: any) => task.name.fr === "Legitimate import");
    assert.equal(legitimate.originTemplateId, template.id);
    assert.equal(legitimate.icon, "🧪");

    state = await rpc(db, "task-save", {
      id: forgedId, language: "fr", name: "Reviewed task", configs: { [roomId]: config },
    });
    const reviewed = state.tasks.find((task: any) => task.id === forgedId);
    assert.equal(reviewed.originTemplateId, undefined);
    assert.equal(reviewed.suggestedPresets, undefined);
    assert.equal(reviewed.icon, undefined);
    assert.equal(reviewed.securityReview, undefined);
    assert.equal(reviewed.needsReview, false);

    state = await rpc(db, "task-save", {
      id: scalarId, language: "fr", name: "Reviewed scalar presets", configs: { [roomId]: config },
    });
    const reviewedScalar = state.tasks.find((task: any) => task.id === scalarId);
    assert.equal(reviewedScalar.originTemplateId, undefined);
    assert.equal(reviewedScalar.suggestedPresets, undefined);
    assert.equal(reviewedScalar.icon, undefined);
    assert.equal(reviewedScalar.securityReview, undefined);
    assert.equal(reviewedScalar.needsReview, false);

    state = await rpc(db, "task-save", {
      id: legitimate.id, language: "fr", name: "Legitimate import", configs: { [roomId]: config },
    });
    const preserved = state.tasks.find((task: any) => task.id === legitimate.id);
    assert.equal(preserved.originTemplateId, template.id);
    assert.equal(preserved.icon, "🧪");
    assert.equal(preserved.securityReview, undefined);
  } finally {
    await db.close();
  }
});

test("markup frequencyCount payload is rejected on task-save, template preset save and task-import", async () => {
  const db = new PGlite();
  try {
    await setup(db);
    // Attribute-breaking string from the stored-HTML-injection finding
    // (report 20261226-174125-1870d0 section 4). The hardened write chain
    // must refuse it everywhere; renderer reproduction seeds legacy JSON
    // directly in tests/task-config-html-security.test.ts.
    const markup =
      '1"><a href="https://evil.example/phish">Click</a><input name="inject" onfocus="alert(1)" data-x="';
    const malicious = { ...cadence, frequencyCount: markup };

    await identity(db, owner);
    let state = await rpc(db, "create", { name: "Markup home", memberName: "Owner" });
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc(db, "task-save", {
      language: "fr",
      name: "Baseline cadence",
      configs: { [roomId]: cadence },
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Baseline cadence").id;
    const before = await snapshot(db);

    // Direct task-save, create and update, rejects the payload.
    await assert.rejects(() => rpc(db, "task-save", {
      language: "fr",
      name: "Injected create",
      configs: { [roomId]: malicious },
    }), /invalid_task_settings/);
    await assert.rejects(() => rpc(db, "task-save", {
      id: taskId,
      language: "fr",
      name: "Baseline cadence",
      configs: { [roomId]: malicious },
    }), /invalid_task_settings/);
    assert.deepEqual(await snapshot(db), before);

    // Template catalog preset save rejects the payload and stores nothing.
    await identity(db, siteAdmin);
    const templatesBefore = await catalog(db, "list");
    await assert.rejects(() => catalog(db, "save", {
      name: { fr: "Modèle injecté", en: "Injected template" },
      presets: { bedroom: malicious },
      published: true,
      isDefault: false,
    }), /invalid_task_settings/);
    assert.deepEqual(await catalog(db, "list"), templatesBefore);

    // A legitimate template saves, then task-import rejects the payload while
    // a legitimate import keeps the numeric cadence unchanged.
    const saved = await catalog(db, "save", {
      name: { fr: "Modèle cadence", en: "Cadence template" },
      presets: { bedroom: cadence },
      published: true,
      isDefault: false,
    });
    const model = saved.templates.find((entry: any) => entry.name.fr === "Modèle cadence");
    assert.equal(model.presets.bedroom.frequencyCount, 3);

    await identity(db, owner);
    const beforeImport = await snapshot(db);
    await assert.rejects(() => rpc(db, "task-import", {
      templateId: model.id,
      language: "fr",
      name: "Import injecté",
      configs: { [roomId]: malicious },
    }), /invalid_task_settings/);
    assert.deepEqual(await snapshot(db), beforeImport);

    state = await rpc(db, "task-import", {
      templateId: model.id,
      language: "fr",
      name: "Import légitime",
      configs: { [roomId]: cadence },
    });
    const imported = state.tasks.find((task: any) => task.name.fr === "Import légitime");
    assert.equal(imported.configs[roomId].frequencyCount, 3);
    assert.equal(imported.configs[roomId].frequencyMode, "daily");
    assert.equal(imported.originTemplateId, model.id);
  } finally {
    await db.close();
  }
});
