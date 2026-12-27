import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const owner = "11111111-1111-4111-8111-111111111111",
  other = "22222222-2222-4222-8222-222222222222";
const cfg = (minutes = 7, difficulty = 3) => ({
  minutes,
  difficulty,
  frequencyDays: 7,
  factor: 3,
});
test("task/room migration, authorization, independent copies, trusted totals and archival", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${owner}'),('${other}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    await db.exec(await readFile("supabase/schema.sql", "utf8"));
    const identity = async (id: string) =>
      db.exec(
        `reset role; select set_config('request.jwt.claim.sub','${id}',false);set role authenticated;`,
      );
    const rpc = async (action: string, payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          "select public.household_action($1,$2::jsonb) data",
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    const catalog = async (action = "list", payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          "select public.task_catalog($1,$2::jsonb) data",
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    await identity(owner);
    let legacy = await rpc("create", { name: "Legacy", memberName: "Owner" });
    legacy = await rpc("declare", {
      requestId: "legacy-record",
      taskId: "vacuum",
      performerId: legacy.currentMemberId,
      roomIds: ["living"],
      minutes: 20,
      performedAt: new Date(Date.now() - 60000).toISOString(),
    });
    const history = structuredClone(legacy.completions);
    await db.exec("reset role");
    await db.exec(await readFile("supabase/task-rooms.sql", "utf8"));
    await db.exec(await readFile("supabase/room-type-catalog.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261212120000_task_effort.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261212160000_validator_completion_corrections.sql", "utf8"));
    await identity(owner);
    let s = (
      await db.query<{ data: any }>("select public.household_snapshot() data")
    ).rows[0].data;
    assert.deepEqual(s.completions, history);
    assert.equal(s.tasks[0].configs.living.minutes, 10);
    assert.equal(s.tasks[0].configs.bedroom.minutes, 10);
    assert.equal(s.tasks[0].needsReview, true);
    await assert.rejects(
      () => db.query("select private.action_v1('garden','{}')"),
      /permission denied/,
    );
    await assert.rejects(
      () => db.query("select * from private.task_templates"),
      /permission denied/,
    );
    assert.equal((await catalog()).isAdmin, false);
    await assert.rejects(() => catalog("save", {}), /forbidden/);
    const newTask = {
      language: "fr",
      name: "Aspirateur adapté",
      configs: { living: cfg(7, 3), bedroom: cfg(9, 2) },
    };
    s = await rpc("task-import", { ...newTask, templateId: "vacuum" });
    const imported = s.tasks.at(-1);
    await assert.rejects(
      () => rpc("task-import", { ...newTask, templateId: "vacuum" }),
      /already_imported/,
    );
    const input = {
      requestId: "trusted",
      taskId: imported.id,
      performerId: s.currentMemberId,
      roomIds: ["living", "bedroom"],
      performedAt: new Date(Date.now() - 120000).toISOString(),
      minutes: 999,
      points: 999999,
    };
    s = await rpc("declare", input);
    const completion = s.completions.at(-1);
    assert.equal(completion.minutes, 16);
    assert.equal(completion.points, 20);
    assert.equal(completion.roomDetails.length, 2);
    assert.equal(completion.status, "provisional");
    assert.equal(
      (await rpc("declare", input)).completions.length,
      s.completions.length,
    );
    await assert.rejects(
      () => rpc("declare", { ...input, requestId: "duplicate" }),
      /duplicate/,
    );
    await assert.rejects(
      () =>
        rpc("declare", {
          ...input,
          requestId: "duplicate-room",
          roomIds: ["living", "living"],
        }),
      /invalid_rooms/,
    );
    s = await rpc("completion-edit", {
      ...input,
      id: completion.id,
      roomIds: ["living"],
    });
    assert.equal(s.completions.at(-1).points, 11);
    assert.equal(s.completions.at(-1).createdAt, completion.createdAt);
    s = await rpc("task-save", {
      ...newTask,
      id: imported.id,
      configs: { living: cfg(20, 3) },
    });
    assert.equal(s.completions.at(-1).points, 11);
    for (const bad of [
      cfg(0),
      cfg(1441),
      cfg(1, 4),
      { ...cfg(), factor: 0 },
      { ...cfg(), frequencyDays: 0 },
    ])
      await assert.rejects(
        () =>
          rpc("task-save", {
            ...newTask,
            id: imported.id,
            configs: { living: bad },
          }),
        /invalid_task_settings/,
      );
    await assert.rejects(
      () => rpc("task-save", { ...newTask, configs: { foreign: cfg() } }),
      /invalid_rooms/,
    );
    s = await rpc("task-save", {
      language: "en",
      name: "Private",
      configs: {},
    });
    assert.equal(s.tasks.at(-1).originTemplateId, undefined);
    await db.exec(
      `reset role;insert into private.site_administrators values('${owner}');set role authenticated;`,
    );
    const model = {
      name: { fr: "Nouveau modèle", en: "New template" },
      presets: { bedroom: cfg() },
      published: true,
      isDefault: true,
    };
    let all = await catalog("save", model);
    const modelId = all.templates.find(
      (t: any) => t.name.en === "New template",
    ).id;
    await assert.rejects(
      () => catalog("save", { ...model, name: { fr: "Nom", en: "" } }),
      /invalid_template/,
    );
    all = await catalog("save", {
      ...model,
      id: "vacuum",
      name: { fr: "Nouveau nom", en: "New name" },
    });
    assert.equal(
      (await rpc("task-save", { ...newTask, id: imported.id })).tasks.find(
        (t: any) => t.id === imported.id,
      ).name.fr,
      newTask.name,
    );
    await catalog("archive", { id: modelId });
    assert.ok(!(await catalog()).templates.some((t: any) => t.id === modelId));
    await identity(other);
    let fresh = await rpc("create", {
      name: "New household",
      memberName: "Other",
    });
    assert.deepEqual(
      fresh.rooms.map((r: any) => r.type),
      ["bedroom", "kitchen", "bathroom", "toilet"],
    );
    assert.equal(fresh.tasks[0].needsReview, undefined);
    assert.equal((await catalog()).isAdmin, false);
    await assert.rejects(
      () => rpc("completion-edit", { ...input, id: completion.id }),
      /forbidden/,
    );
    await assert.rejects(() => rpc("declare", input), /invalid_selection/);
    for (let i = 0; i < 16; i++)
      fresh = await rpc("room-save", {
        type: "bedroom",
        customName: `Bedroom ${i + 2}`,
      });
    await assert.rejects(
      () => rpc("room-save", { type: "garden", customName: "" }),
      /room_limit/,
    );
    fresh = await rpc("room-archive", { id: fresh.rooms.at(-1).id });
    fresh = await rpc("room-save", { type: "custom", customName: "Workshop" });
    assert.equal(fresh.rooms.filter((r: any) => !r.archived).length, 20);
    await assert.rejects(
      () => rpc("room-save", { type: "custom", customName: "" }),
      /invalid_room/,
    );
    await db.exec(
      `reset role;update private.memberships set role='adult',can_configure=false where user_id='${other}';set role authenticated;`,
    );
    for (const [a, p] of [
      ["task-save", newTask],
      ["room-save", { type: "kitchen", customName: "" }],
      ["room-archive", { id: "bedroom" }],
      ["task-import", { ...newTask, templateId: "vacuum" }],
    ])
      await assert.rejects(() => rpc(a as string, p), /forbidden/);
    await db.exec(
      `reset role;update private.memberships set can_configure=true where user_id='${other}';set role authenticated;`,
    );
    await rpc("task-save", {
      language: "en",
      name: "Delegated",
      configs: { bedroom: cfg() },
    });
    await identity(owner);
    s = await rpc("room-archive", { id: "living" });
    assert.deepEqual(s.completions[0], history[0]);
    await assert.rejects(
      () => rpc("declare", { ...input, requestId: "archived-room" }),
      /invalid_rooms/,
    );
    s = await rpc("task-archive", { id: imported.id });
    await assert.rejects(
      () =>
        rpc("declare", {
          ...input,
          requestId: "archived-task",
          roomIds: ["bedroom"],
        }),
      /invalid_selection/,
    );
    await db.exec("reset role");
    await db.exec(await readFile("supabase/task-rooms.sql", "utf8"));
    await identity(owner);
    assert.deepEqual(
      (await db.query<{ data: any }>("select public.household_snapshot() data"))
        .rows[0].data.completions[0],
      history[0],
    );
  } finally {
    await db.close();
  }
});

test("migration uses stable remainders and never divides or changes historical totals", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;`,
    );
    await db.exec(await readFile("supabase/schema.sql", "utf8"));
    await db.exec(await readFile("supabase/task-rooms.sql", "utf8"));
    for (const minutes of [1, 5, 20]) {
      const state = {
        rooms: [{ id: "living", name: { fr: "Salon", en: "Living room" } }],
        tasks: [
          {
            id: "legacy",
            roomIds: ["a", "b", "c"],
            minutes,
            difficulty: 3,
            frequencyDays: 7,
            factor: 3,
          },
        ],
        completions: [{ points: 999, minutes: 88 }],
      };
      const result = (
        await db.query<{ data: any }>(
          "select private.upgrade_task_rooms($1::jsonb) data",
          [JSON.stringify(state)],
        )
      ).rows[0].data;
      assert.equal(
        Object.values(result.tasks[0].configs).reduce(
          (sum: number, c: any) => sum + c.minutes,
          0,
        ),
        Math.max(minutes, 3),
      );
      assert.deepEqual(result.completions, state.completions);
      if (minutes === 5)
        assert.deepEqual(
          Object.values(result.tasks[0].configs).map((c: any) => c.minutes),
          [2, 2, 1],
        );
    }
  } finally {
    await db.close();
  }
});

test("owner and allowed members correct pending declarations, including time spent", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${owner}'),('${other}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    await db.exec(await readFile("supabase/schema.sql", "utf8"));
    await db.exec(await readFile("supabase/task-rooms.sql", "utf8"));
    await db.exec(await readFile("supabase/room-type-catalog.sql", "utf8"));
    await db.exec(
      await readFile(
        "supabase/migrations/20261212120000_task_effort.sql",
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        "supabase/migrations/20261212160000_validator_completion_corrections.sql",
        "utf8",
      ),
    );
    const identity = async (id: string) =>
      db.exec(
        `reset role; select set_config('request.jwt.claim.sub','${id}',false);set role authenticated;`,
      );
    const rpc = async (action: string, payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          "select public.household_action($1,$2::jsonb) data",
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    await identity(owner);
    const created = await rpc("create", { name: "Family", memberName: "Owner" });
    const adultMembership = "33333333-3333-4333-8333-333333333333";
    await db.exec(
      `reset role;insert into private.memberships(id,household_id,user_id,role,can_validate) values('${adultMembership}','${created.householdId}','${other}','adult',false);set role authenticated;`,
    );
    const performedAt = new Date(Date.now() - 60000).toISOString();
    // An adult without validation rights declares a task for themselves.
    await identity(other);
    let s = await rpc("declare", {
      requestId: "adult-1",
      taskId: "vacuum",
      performerId: adultMembership,
      roomIds: ["bedroom", "kitchen"],
      performedAt,
    });
    const pending = s.completions.at(-1);
    assert.equal(pending.status, "provisional");
    assert.equal(pending.authorId, adultMembership);
    assert.equal(pending.minutes, 20);
    // Imported presets carry the converted effort level (2 → ×1).
    assert.equal(pending.points, 20);
    // The author keeps the right to correct their own provisional declaration.
    s = await rpc("completion-edit", {
      id: pending.id,
      requestId: "adult-1",
      taskId: "vacuum",
      performerId: adultMembership,
      roomIds: ["bedroom"],
      performedAt,
    });
    assert.equal(s.completions.at(-1).points, 10);
    assert.equal(s.completions.at(-1).authorId, adultMembership);
    // A member without validation rights may not correct someone else's entry.
    await identity(owner);
    const own = await rpc("declare", {
      requestId: "owner-1",
      taskId: "vacuum",
      performerId: created.currentMemberId,
      roomIds: ["bedroom"],
      performedAt: new Date(Date.now() - 300000).toISOString(),
    });
    const ownPending = own.completions.at(-1);
    await identity(other);
    await assert.rejects(
      () =>
        rpc("completion-edit", {
          id: ownPending.id,
          requestId: "owner-1",
          taskId: "vacuum",
          performerId: created.currentMemberId,
          roomIds: ["bedroom"],
          performedAt: new Date(Date.now() - 300000).toISOString(),
        }),
      /forbidden/,
    );
    // The owner corrects the pending declaration, adjusting the time spent.
    await identity(owner);
    for (const roomMinutes of [
      "quick",
      { bedroom: 0 },
      { bedroom: 1441 },
      { foreign: 5 },
    ])
      await assert.rejects(
        () =>
          rpc("completion-edit", {
            id: pending.id,
            requestId: "adult-1",
            taskId: "vacuum",
            performerId: adultMembership,
            roomIds: ["bedroom", "kitchen"],
            performedAt,
            roomMinutes,
          }),
        /invalid_duration|invalid_rooms/,
      );
    s = await rpc("completion-edit", {
      id: pending.id,
      requestId: "adult-1",
      taskId: "vacuum",
      performerId: adultMembership,
      roomIds: ["bedroom", "kitchen"],
      performedAt,
      roomMinutes: { bedroom: 6 },
    });
    const corrected = s.completions.find((c: any) => c.id === pending.id);
    assert.equal(corrected.minutes, 16);
    assert.equal(corrected.points, 16); // 6 min × 1 + 10 min × 1
    assert.equal(corrected.authorId, adultMembership);
    assert.equal(corrected.correctedById, created.currentMemberId);
    // A correction keeps the declaration pending: validation stays explicit.
    assert.equal(corrected.status, "provisional");
    assert.equal(corrected.roomDetails[0].minutes, 6);
    assert.equal(corrected.roomDetails[0].points, 6);
    s = await rpc("status", { id: pending.id, status: "validated" });
    assert.equal(
      s.completions.find((c: any) => c.id === pending.id).status,
      "validated",
    );
  } finally {
    await db.close();
  }
});
