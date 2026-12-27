import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const owner = "11111111-1111-4111-8111-111111111111";
const adult = "22222222-2222-4222-8222-222222222222";
const siteAdmin = "33333333-3333-4333-8333-333333333333";
const config = { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 7 };

test("icon editing is atomic, preserved and manager-only across current and legacy SQL paths", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key, email text); insert into auth.users values('${owner}','owner@example.test'),('${adult}','adult@example.test'),('${siteAdmin}','admin@tidykinly.invalid'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    for (const file of [
      "supabase/schema.sql",
      "supabase/task-rooms.sql",
      "supabase/room-type-catalog.sql",
      "supabase/migrations/20261212120000_task_effort.sql",
      "supabase/migrations/20261212160000_validator_completion_corrections.sql",
      "supabase/migrations/20261213120000_multi_household_membership.sql",
      "supabase/migrations/20261219160000_household_admin_completion.sql",
      "supabase/migrations/20261220190000_household_managers.sql",
      "supabase/migrations/20261226105500_household_manager_task_save.sql",
      "supabase/migrations/20261226123000_task_icon_actions.sql",
      "supabase/migrations/20261226143000_single_character_icons.sql",
      "supabase/migrations/20261226190000_task_config_security.sql",
    ])
      await db.exec(await readFile(file, "utf8"));

    // The public migration pins no account (see CONTRIBUTING.md): designate
    // the fixture site administrator explicitly after applying the schema.
    await db.exec(`insert into private.site_administrators(user_id) values('${siteAdmin}') on conflict do nothing`);

    const identity = async (id: string) =>
      db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
    const rpc = async (action: string, payload: unknown = {}) =>
      (await db.query<{ data: any }>("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;
    const catalog = async (action = "list", payload: unknown = {}) =>
      (await db.query<{ data: any }>("select public.task_catalog($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;

    await identity(owner);
    let state = await rpc("create", { name: "Icon home", memberName: "Owner" });
    const roomId = state.rooms.find((room: any) => room.type === "bedroom").id;
    state = await rpc("task-save", {
      language: "fr",
      name: "Tâche icône",
      configs: { [roomId]: config },
      icon: "🧹",
    });
    const taskId = state.tasks.find((task: any) => task.name.fr === "Tâche icône").id;
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧹");
    state = await rpc("task-save", {
      id: taskId,
      language: "fr",
      name: "Tâche renommée",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧹");

    state = await rpc("room-save", { type: "bedroom", customName: "Chambre icône", icon: "🛠️" });
    const customRoom = state.rooms.find((room: any) => room.customName === "Chambre icône");
    assert.equal(customRoom.icon, "🛠️");
    state = await rpc("room-save", { id: customRoom.id, type: "bedroom", customName: "Chambre renommée" });
    assert.equal(state.rooms.find((room: any) => room.id === customRoom.id).icon, "🛠️");

    // A configuration delegate can edit settings but cannot supply an icon.
    await db.exec("reset role");
    await db.exec(`insert into private.memberships(id,household_id,user_id,role,can_configure,can_manage) values(gen_random_uuid(),'${state.householdId}','${adult}','adult',true,false);`);
    await identity(adult);
    state = await rpc("task-save", {
      id: taskId,
      language: "fr",
      name: "Modification déléguée",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧹");
    await assert.rejects(() => rpc("task-save", {
      id: taskId,
      language: "fr",
      name: "Icône interdite",
      configs: { [roomId]: config },
      icon: "❌",
    }), /forbidden/);
    await assert.rejects(() => rpc("room-save", {
      id: customRoom.id,
      type: "bedroom",
      customName: "Chambre renommée",
      icon: "❌",
    }), /forbidden/);

    // Designation as manager permits the same atomic payloads.
    await db.exec("reset role");
    await db.exec(`update private.memberships set can_manage=true,can_configure=false where user_id='${adult}';`);
    await identity(adult);
    state = await rpc("task-save", {
      id: taskId,
      language: "fr",
      name: "Modification responsable",
      configs: { [roomId]: config },
      icon: "🧽",
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧽");
    state = await rpc("room-save", {
      id: customRoom.id,
      type: "bedroom",
      customName: "Chambre responsable",
      icon: "🚪",
    });
    assert.equal(state.rooms.find((room: any) => room.id === customRoom.id).icon, "🚪");

    // The legacy action accepts and preserves icons for the same manager.
    await db.exec("reset role");
    await db.exec("begin");
    await db.exec(`select set_config('request.jwt.claim.sub','${adult}',false);`);
    const legacy = await db.query<{ data: any }>("select private.action_v1('task-save',$1::jsonb) data", [JSON.stringify({
      id: taskId,
      language: "fr",
      name: "Modification legacy",
      roomIds: [roomId],
      difficulty: 2,
      minutes: 10,
      factor: 3,
      frequencyDays: 7,
      icon: "🧼",
    })]);
    assert.equal(legacy.rows[0].data.tasks.find((task: any) => task.id === taskId).icon, "🧼");
    await db.exec("rollback");

    // Shared templates retain their icon and pass it to imported copies.
    await identity(siteAdmin);
    let list = await catalog("save", {
      name: { fr: "Modèle icône", en: "Icon template" },
      presets: { bedroom: config },
      published: true,
      isDefault: false,
      icon: "🧪",
    });
    const template = list.templates.find((model: any) => model.name.fr === "Modèle icône");
    assert.equal(template.icon, "🧪");
    list = await catalog("save", {
      id: template.id,
      name: { fr: "Modèle renommé", en: "Renamed template" },
      presets: { bedroom: config },
      published: true,
      isDefault: false,
    });
    assert.equal(list.templates.find((model: any) => model.id === template.id).icon, "🧪");
    await assert.rejects(() => catalog("save", {
      name: { fr: "Invalide", en: "Invalid" },
      presets: {},
      published: false,
      isDefault: false,
      icon: "",
    }), /invalid_template/);

    await identity(owner);
    state = await rpc("task-import", {
      templateId: template.id,
      language: "fr",
      name: "Copie icône",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.originTemplateId === template.id).icon, "🧪");

    // Replay is safe and does not remove the stored icon.
    await db.exec("reset role");
    const migration = await readFile("supabase/migrations/20261226190000_task_config_security.sql", "utf8");
    await db.exec(migration);
    await db.exec(migration);
    await identity(owner);
    state = await rpc("task-save", {
      id: taskId,
      language: "fr",
      name: "Après replay",
      configs: { [roomId]: config },
    });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧽");
  } finally {
    await db.close();
  }
});
