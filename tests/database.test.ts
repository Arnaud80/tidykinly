import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const u1 = "11111111-1111-4111-8111-111111111111",
  u2 = "22222222-2222-4222-8222-222222222222";
test("database authorization, isolation, trusted points, duplicates and cancellation", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${u1}'),('${u2}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`,
    );
    await db.exec(
      await readFile(
        new URL("../supabase/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    const identity = async (id: string) => {
      await db.exec(
        `reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`,
      );
    };
    const rpc = async (action: string, payload: unknown) => {
      const r = await db.query<{ data: any }>(
        "select public.household_action($1,$2::jsonb) data",
        [action, JSON.stringify(payload)],
      );
      return r.rows[0].data;
    };
    await db.exec("set role anon");
    await assert.rejects(() => db.query("select public.household_snapshot()"));
    await identity("");
    await assert.rejects(
      () => rpc("create", { name: "Unauthorized", memberName: "X" }),
      /unauthenticated/,
    );
    await identity(u1);
    let s = await rpc("create", { name: "Family One", memberName: "Camille" });
    const ownerId = s.currentMemberId;
    const taskDefinition = {
      ...s.tasks[0],
      name: s.tasks[0].name.fr,
      language: "fr",
      difficulty: 4,
      minutes: 30,
      factor: 5,
      frequencyDays: 10,
    };
    s = await rpc("task-save", taskDefinition);
    assert.equal(s.tasks[0].difficulty, 4);
    const { id: ignoredId, ...newTask } = taskDefinition;
    s = await rpc("task-save", {
      ...newTask,
      name: "Vitres",
      language: "fr",
      frequencyDays: null,
    });
    assert.equal(s.tasks.length, 4);
    assert.equal(s.tasks[3].frequencyDays, null);
    for (const bad of [
      { factor: 0 },
      { difficulty: 6 },
      { minutes: 1441 },
      { minutes: 1.5 },
      { frequencyDays: 0 },
      { frequencyDays: 3651 },
      { name: " " },
      { roomIds: [] },
      { roomIds: ["living", "living"] },
      { roomIds: ["foreign-room"] },
      { id: "foreign-task" },
    ]) {
      await assert.rejects(() =>
        rpc("task-save", { ...taskDefinition, ...bad }),
      );
    }
    s = await rpc("task-save", {
      ...taskDefinition,
      difficulty: 3,
      minutes: 20,
      frequencyDays: 7,
    });

    await assert.rejects(
      () => db.query("select * from private.households"),
      /permission denied/,
    );
    s = await rpc("garden", {});
    assert.equal(s.rooms.filter((r: any) => r.id === "garden").length, 1);
    s = await rpc("garden", {});
    assert.equal(s.rooms.filter((r: any) => r.id === "garden").length, 1);
    assert.equal(s.initial["garden-task:garden"], undefined);
    s = await rpc("member", { name: "Léa", role: "child" });
    const childId = s.members[1].id;
    const input = {
      requestId: crypto.randomUUID(),
      taskId: "vacuum",
      performerId: childId,
      roomIds: ["living"],
      performedAt: new Date(Date.now() - 60000).toISOString(),
      minutes: 20,
      points: 999999,
      status: "validated",
      authorId: childId,
    };
    s = await rpc("declare", input);
    assert.equal(s.completions[0].points, 60);
    assert.equal(s.completions[0].authorId, ownerId);
    assert.equal(s.completions[0].status, "validated");
    const recorded = structuredClone(s.completions[0]);
    s = await rpc("task-save", {
      ...taskDefinition,
      roomIds: ["living", "bedroom"],
    });
    assert.deepEqual(s.completions[0], recorded);
    s = await rpc("task-save", {
      ...taskDefinition,
      difficulty: 3,
      minutes: 20,
      frequencyDays: 7,
    });

    assert.equal((await rpc("declare", input)).completions.length, 1);
    await assert.rejects(
      () => rpc("declare", { ...input, requestId: crypto.randomUUID() }),
      /duplicate/,
    );
    await assert.rejects(
      () =>
        rpc("declare", {
          ...input,
          requestId: crypto.randomUUID(),
          roomIds: ["garden"],
        }),
      /invalid_rooms/,
    );
    await assert.rejects(
      () =>
        rpc("declare", {
          ...input,
          requestId: crypto.randomUUID(),
          minutes: 0,
        }),
      /invalid_duration/,
    );
    await assert.rejects(
      () =>
        rpc("declare", {
          ...input,
          requestId: crypto.randomUUID(),
          minutes: 1.5,
        }),
      /invalid_duration/,
    );
    const own = await rpc("declare", {
      ...input,
      requestId: crypto.randomUUID(),
      performerId: ownerId,
      confirmDuplicate: true,
    });
    assert.equal(own.completions[1].status, "provisional");
    await assert.rejects(
      () => rpc("status", { id: own.completions[1].id, status: "validated" }),
      /forbidden/,
    );
    s = await rpc("status", { id: s.completions[0].id, status: "cancelled" });
    assert.equal(s.completions[0].status, "cancelled");
    await identity(u2);
    let other = await rpc("create", { name: "Family Two", memberName: "Alex" });
    assert.equal(other.completions.length, 0);
    await assert.rejects(
      () => rpc("declare", { ...input, requestId: crypto.randomUUID() }),
      /invalid_selection/,
    );
    await assert.rejects(
      () => rpc("status", { id: s.completions[0].id, status: "cancelled" }),
      /invalid_status/,
    );
    await assert.rejects(
      () => rpc("task-save", { ...taskDefinition, id: s.tasks[3].id }),
      /task_not_found/,
    );
    // Simulate an invited adult, using privileged fixture setup only.
    await db.exec(
      `reset role; update private.memberships set role='adult',can_validate=false where user_id='${u2}'; set role authenticated;`,
    );
    await assert.rejects(() => rpc("theme", { theme: "modern" }), /feature_retired/);
    await assert.rejects(() => rpc("task-save", taskDefinition), /forbidden/);
    await db.exec(
      `reset role; update private.memberships set can_configure=true where user_id='${u2}'; set role authenticated;`,
    );
    other = await rpc("task-save", taskDefinition);
    assert.equal(other.tasks[0].difficulty, 4);
    assert.equal(other.canConfigureTasks, true);
    await db.exec(
      `reset role; update private.memberships set role='child' where user_id='${u2}'; set role authenticated;`,
    );
    await assert.rejects(() => rpc("task-save", taskDefinition), /forbidden/);
    await db.exec(
      `reset role; update private.memberships set role='adult',can_configure=false where user_id='${u2}'; set role authenticated;`,
    );

    await assert.rejects(
      () => rpc("member", { name: "Intruder", role: "child" }),
      /forbidden/,
    );
    await assert.rejects(
      () => rpc("initialize", { roomId: "living" }),
      /forbidden/,
    );
    await identity(u1);
    await assert.rejects(() => rpc("theme", { theme: "modern" }), /feature_retired/);
    await db.exec(
      `reset role; update private.households set state=jsonb_set(state,'{completions,1,createdAt}',to_jsonb('2026-01-01T00:00:00.000Z'::text)) where id='${s.householdId}'; set role authenticated;`,
    );
    const snapshot = await db.query<{ data: any }>(
      "select public.household_snapshot() data",
    );
    assert.equal(snapshot.rows[0].data.completions[1].status, "validated");
  } finally {
    await db.close();
  }
});
