import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const adminId = "11111111-1111-4111-8111-111111111111",
  memberId = "22222222-2222-4222-8222-222222222222";
test("only site administrators manage shared room suggestions; copies and initial rooms survive hiding", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${adminId}'),('${memberId}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    for (const file of [
      "schema.sql",
      "task-rooms.sql",
      "room-type-catalog.sql",
      "migrations/20261226190000_task_config_security.sql",
    ])
      await db.exec(await readFile("supabase/" + file, "utf8"));
    const identity = async (id: string) =>
      db.exec(
        `reset role;select set_config('request.jwt.claim.sub','${id}',false);set role authenticated;`,
      );
    const rpc = async (fn: string, action: string, payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          `select public.${fn}($1,$2::jsonb) data`,
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    const catalog = (action = "list", payload: unknown = {}) =>
      rpc("task_catalog", action, payload);
    const household = (action: string, payload: unknown = {}) =>
      rpc("household_action", action, payload);
    await identity(adminId);
    let original = await household("create", {
      name: "Original",
      memberName: "Admin",
    });
    assert.equal((await catalog()).roomTypes.length, 11);
    await assert.rejects(
      () =>
        catalog("room-type-save", {
          name: { fr: "Bureau", en: "Office" },
          icon: "💼",
        }),
      /forbidden/,
    );
    await assert.rejects(
      () => db.query("select * from private.room_type_catalog"),
      /permission denied/,
    );
    await db.exec(
      `reset role;insert into private.site_administrators values('${adminId}');set role authenticated;`,
    );
    let list = await catalog("room-type-save", {
      name: { fr: "Bureau", en: "Office" },
      icon: "💼",
    });
    const office = list.roomTypes.find((t: any) => t.name.en === "Office");
    assert.ok(office.type.startsWith("room_"));
    let s = await household("room-save", { type: office.type, customName: "" });
    const room = s.rooms.at(-1);
    assert.equal(room.name.en, "Office");
    const config = { minutes: 5, difficulty: 2, frequencyDays: 7, factor: 3 };
    list = await catalog("save", {
      name: { fr: "Nettoyer le bureau", en: "Clean the office" },
      presets: { [office.type]: config },
      published: true,
      isDefault: false,
    });
    const model = list.templates.find(
      (t: any) => t.name.en === "Clean the office",
    );
    await catalog("room-type-save", {
      type: office.type,
      name: { fr: "Espace de travail", en: "Workspace" },
      icon: "🖥️",
    });
    s = (
      await db.query<{ data: any }>("select public.household_snapshot() data")
    ).rows[0].data;
    assert.deepEqual(s.rooms.at(-1), room);
    await catalog("room-type-hide", { type: office.type });
    await assert.rejects(
      () => household("room-save", { type: office.type, customName: "" }),
      /inactive_room_type/,
    );
    s = await household("room-save", {
      id: room.id,
      type: office.type,
      customName: "My office",
    });
    assert.equal(s.rooms.at(-1).name.en, "My office");
    await catalog("save", { ...model });
    await assert.rejects(
      () =>
        catalog("save", {
          name: { fr: "Autre modèle", en: "Other model" },
          presets: { [office.type]: config },
          published: true,
          isDefault: false,
        }),
      /inactive_room_type/,
    );
    await catalog("room-type-restore", { type: office.type });
    s = await household("room-save", { type: office.type, customName: "" });
    assert.equal(s.rooms.at(-1).name.en, "Workspace");
    for (const invalid of [
      { name: { fr: "", en: "Valid" }, icon: "💼" },
      { name: { fr: "Valid", en: "" }, icon: "💼" },
      { name: { fr: "Valid", en: "Valid" }, icon: "" },
    ])
      await assert.rejects(
        () => catalog("room-type-save", invalid),
        /invalid_room_type/,
      );
    await assert.rejects(
      () =>
        catalog("room-type-save", {
          name: { fr: " chambre ", en: "Unique office" },
          icon: "💼",
        }),
      /unique/,
    );
    await assert.rejects(
      () => catalog("room-type-hide", { type: "custom" }),
      /custom_room_required/,
    );
    await catalog("room-type-hide", { type: "bedroom" });
    await identity(memberId);
    original = await household("create", { name: "New", memberName: "Member" });
    assert.equal(original.rooms.length, 4);
    assert.ok(original.rooms.some((r: any) => r.type === "bedroom"));
    for (const action of [
      "room-type-save",
      "room-type-hide",
      "room-type-restore",
    ])
      await assert.rejects(
        () =>
          catalog(action, {
            type: office.type,
            name: { fr: "Test", en: "Test" },
            icon: "💼",
          }),
        /forbidden/,
      );
    await assert.rejects(
      () =>
        db.query(
          "select private.catalog_action_rooms_base('room-type-save','{}')",
        ),
      /permission denied/,
    );
    await assert.rejects(
      () => db.query("select private.action_rooms_base('room-save','{}')"),
      /permission denied/,
    );
    await db.exec("reset role");
    await db.exec(await readFile("supabase/room-type-catalog.sql", "utf8"));
    await db.exec(await readFile("supabase/task-rooms.sql", "utf8"));
    await db.exec(await readFile("supabase/room-type-catalog.sql", "utf8"));
    await identity(adminId);
    list = await catalog();
    assert.equal(
      list.roomTypes.find((t: any) => t.type === office.type).name.en,
      "Workspace",
    );
    assert.equal(
      list.roomTypes.find((t: any) => t.type === "bedroom").active,
      false,
    );
    await household("room-save", {
      type: office.type,
      customName: "Replay works",
    });
    await db.exec("reset role;set role anon");
    await assert.rejects(
      () => db.query("select public.task_catalog('list','{}')"),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});
