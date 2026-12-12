import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const owner = "11111111-4111-8111-1111-111111111111";

// Loads the full local snapshot chain, ending with the declaration-comfort
// migration, mirroring scripts/preprod-local.mjs.
const loadSchema = async (db: PGlite) => {
  for (const file of [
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
    "supabase/migrations/20261212220000_declaration_comfort.sql",
  ]) {
    await db.exec(await readFile(file, "utf8"));
  }
};

test("declaration comfort: baselines, frequency scale, zero impact and ad hoc tasks", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${owner}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    await loadSchema(db);
    const identity = () =>
      db.exec(
        `reset role; select set_config('request.jwt.claim.sub','${owner}',false);set role authenticated;`,
      );
    const rpc = async (action: string, payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          "select public.household_action($1,$2::jsonb) data",
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    await identity();
    // Creation seeds a baseline for every default recurring task/room pair.
    let s = await rpc("create", { name: "Confort", memberName: "Arnaud" });
    const memberId = s.currentMemberId;
    assert.equal(Object.keys(s.initial).length > 0, true);
    assert.ok(s.initial["vacuum:bedroom"], "vacuum bedroom baseline");
    // counter recurs daily: its baseline exists too.
    assert.ok(s.initial["counter:kitchen"]);

    // A newly assigned room receives its baseline immediately.
    s = await rpc("room-save", { type: "bedroom", customName: "Chambre Parents" });
    const parents = s.rooms.find((r: any) => r.customName === "Chambre Parents").id;
    s = await rpc("room-assign", { roomId: parents, taskIds: ["vacuum"] });
    assert.ok(s.initial[`vacuum:${parents}`], "assignment baseline");

    // Fractional frequency (three times a day) and zero impact are accepted.
    s = await rpc("task-save", {
      id: "vacuum",
      language: "fr",
      name: "Passer l’aspirateur",
      configs: {
        bedroom: { minutes: 5, difficulty: 1, factor: 0, frequencyDays: 1 / 3 },
        [parents]: { minutes: 5, difficulty: 1, factor: 2, frequencyDays: 365 },
      },
    });
    const vacuum = s.tasks.find((t: any) => t.id === "vacuum");
    assert.equal(vacuum.configs.bedroom.frequencyDays, 1 / 3);
    assert.equal(vacuum.configs[parents].frequencyDays, 365);
    assert.equal(vacuum.configs.bedroom.factor, 0);

    // Ad hoc declaration: creates an unlisted one-off task and the completion.
    s = await rpc("declare", {
      requestId: "adhoc-1",
      adhocTask: { name: "Mettre la table", minutes: 10 },
      performerId: memberId,
      roomIds: [parents],
      performedAt: new Date().toISOString(),
      roomMinutes: { [parents]: 10 },
    });
    const adhoc = s.tasks.find((t: any) => t.adhoc);
    assert.ok(adhoc, "ad hoc task created");
    assert.equal(adhoc.name.fr, "Mettre la table");
    assert.equal(adhoc.frequencyDays, null);
    assert.equal(
      s.completions.some((c: any) => c.taskId === adhoc.id),
      true,
    );
    assert.equal(s.completions.at(-1).points, 10);

    // Saving through the editor promotes the ad hoc task into the catalog.
    s = await rpc("task-save", {
      id: adhoc.id,
      language: "fr",
      name: "Mettre la table",
      configs: {
        [parents]: { minutes: 10, difficulty: 2, factor: 3, frequencyDays: null },
      },
    });
    assert.equal(s.tasks.find((t: any) => t.id === adhoc.id).adhoc, undefined);

    // The declaring member may adjust the time spent per room.
    s = await rpc("declare", {
      requestId: "duration-1",
      taskId: "vacuum",
      performerId: memberId,
      roomIds: [parents],
      performedAt: new Date(Date.now() - 60000).toISOString(),
      roomMinutes: { [parents]: 45 },
    });
    assert.equal(s.completions.at(-1).minutes, 45);
    // difficulty 1 preset → ×0.8
    assert.equal(s.completions.at(-1).points, 36);
  } finally {
    await db.close();
  }
});

test("migration backfills legacy households missing baseline dates", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${owner}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    // Load everything except the comfort migration first, to build a legacy
    // household without baselines.
    for (const file of [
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
    ]) {
      await db.exec(await readFile(file, "utf8"));
    }
    await db.exec(
      `reset role; select set_config('request.jwt.claim.sub','${owner}',false);set role authenticated;`,
    );
    await db.query("select public.household_action($1,$2::jsonb)", [
      "create",
      JSON.stringify({ name: "Legacy", memberName: "Arnaud" }),
    ]);
    await db.exec("reset role");
    await db.exec("update private.households set state=jsonb_set(state,'{initial}','{}'::jsonb)");
    await db.exec(
      await readFile(
        "supabase/migrations/20261212220000_declaration_comfort.sql",
        "utf8",
      ),
    );
    await db.exec("reset role");
    await db.exec(
      `select set_config('request.jwt.claim.sub','${owner}',false);set role authenticated;`,
    );
    const s = (
      await db.query<{ data: any }>("select public.household_snapshot() data")
    ).rows[0].data;
    assert.ok(Object.keys(s.initial).length > 0, "baselines restored");
    assert.ok(s.initial["vacuum:bedroom"]);
  } finally {
    await db.close();
  }
});
