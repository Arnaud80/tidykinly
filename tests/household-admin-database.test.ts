import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const owner = "11111111-1111-4111-8111-111111111111";
const joiner = "22222222-2222-4222-8222-222222222222";
const siteAdmin = "33333333-3333-4333-8333-333333333333";

test("household managers are distinct from the singleton site administrator", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz); insert into auth.users values('${owner}','owner@example.test',now()),('${joiner}','joiner@example.test',now()),('${siteAdmin}','admin@tidykinly.invalid',now()); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`,
    );
    for (const file of [
      "supabase/schema.sql",
      "supabase/invitations.sql",
      "supabase/task-rooms.sql",
      "supabase/room-type-catalog.sql",
      "supabase/migrations/20261212120000_task_effort.sql",
      "supabase/migrations/20261212160000_validator_completion_corrections.sql",
      "supabase/migrations/20261213120000_multi_household_membership.sql",
      "supabase/migrations/20261219160000_household_admin_completion.sql",
      "supabase/migrations/20261220190000_household_managers.sql",
      "supabase/migrations/20261226105500_household_manager_task_save.sql",
      "supabase/migrations/20261228000000_household_manager_legacy_flag_cleanup.sql",
    ]) {
      await db.exec(await readFile(file, "utf8"));
    }
    // The public migration pins no account (see CONTRIBUTING.md): designate
    // the fixture site administrator explicitly after applying the schema.
    await db.exec(`insert into private.site_administrators(user_id) values('${siteAdmin}') on conflict do nothing`);
    const identity = async (id: string) =>
      db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
    const rpc = async (action: string, payload: unknown = {}) =>
      (await db.query<{ data: any }>("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;
    const snapshot = async () =>
      (await db.query<{ data: any }>("select public.household_snapshot() data")).rows[0].data;
    const catalog = async () =>
      (await db.query<{ data: any }>("select public.task_catalog('list','{}'::jsonb) data")).rows[0].data;

    await identity(owner);
    const home = await rpc("create", { name: "Home", memberName: "Owner" });
    const ownerMemberId = home.currentMemberId;
    await identity(joiner);
    await rpc("create", { name: "Own", memberName: "Joiner" });
    await db.exec("reset role; set role service_role");
    const issue = await db.query<{ data: any }>("select public.household_invitation_issue($1,$2) data", [owner, "joiner@example.test"]);
    await identity(joiner);
    const joined = await db.query<{ data: any }>("select public.household_invitation('join',$1::jsonb) data", [JSON.stringify({ token: issue.rows[0].data.token, memberName: "Joiner" })]);
    const joinerMemberId = joined.rows[0].data.currentMemberId;

    // Legacy household-admin flags are revoked, even if an old row still has one.
    await db.exec("reset role");
    await db.exec(`update private.memberships set can_admin=true where id='${joinerMemberId}'`);
    const cleanup = await readFile("supabase/migrations/20261228000000_household_manager_legacy_flag_cleanup.sql", "utf8");
    await db.exec(cleanup);
    const cleaned = await db.query<{ can_admin: boolean; xmin: string }>(
      `select can_admin,xmin::text as xmin from private.memberships where id='${joinerMemberId}'`,
    );
    assert.equal(cleaned.rows[0].can_admin, false);
    // Replaying the incremental cleanup is a true no-op for compliant rows.
    await db.exec(cleanup);
    const replayed = await db.query<{ can_admin: boolean; xmin: string }>(
      `select can_admin,xmin::text as xmin from private.memberships where id='${joinerMemberId}'`,
    );
    assert.deepEqual(replayed.rows[0], cleaned.rows[0]);
    await identity(joiner);
    let legacyState = await snapshot();
    assert.equal(legacyState.canManage, false);
    assert.equal(legacyState.canAdmin, false);
    await assert.rejects(() => rpc("task-save", {}), /forbidden/);

    await identity(owner);
    await assert.rejects(() => rpc("admin-save", { memberId: joinerMemberId, canAdmin: true }), /unknown_action/);
    await assert.rejects(() => rpc("manager-save", { memberId: ownerMemberId, canManage: true }), /invalid_manager/);
    let state = await rpc("manager-save", { memberId: joinerMemberId, canManage: true });
    assert.equal(state.members.find((member: any) => member.id === joinerMemberId).canManage, true);
    assert.equal(state.members.find((member: any) => member.id === joinerMemberId).canAdmin, false);

    await identity(joiner);
    state = await snapshot();
    assert.equal(state.canManage, true);
    assert.equal(state.canAdmin, false);
    assert.equal(state.canConfigureTasks, true);
    const roomId = state.rooms[0].id;
    const taskId = state.tasks[0].id;
    const declarationRoomId = state.tasks[0].roomIds[0];

    // Legacy hosted chains can route task-save through action_v1. Exercise
    // that path as the designated manager, then roll back its fixture write.
    await db.exec("reset role");
    await db.exec("begin");
    await db.exec(`select set_config('request.jwt.claim.sub','${joiner}',false);`);
    const legacyResult = await db.query<{ data: any }>(
      "select private.action_v1('task-save',$1::jsonb) data",
      [JSON.stringify({
        language: "fr",
        name: "Legacy manager task",
        roomIds: [roomId],
        difficulty: 2,
        minutes: 10,
        factor: 3,
        frequencyDays: 7,
      })],
    );
    assert.ok(legacyResult.rows[0].data.tasks.some((task: any) => task.name.fr === "Legacy manager task"));
    await db.exec("rollback");
    await identity(joiner);

    state = await rpc("room-icon-save", { id: roomId, icon: "🛠️" });
    assert.equal(state.rooms.find((room: any) => room.id === roomId).icon, "🛠️");
    state = await rpc("task-icon-save", { id: taskId, icon: "🧼" });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧼");
    state = await rpc("task-save", {
      language: "fr",
      name: "Manager task",
      roomIds: [roomId],
      configs: { [roomId]: { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 7 } },
    });
    assert.ok(state.tasks.some((task: any) => task.name.fr === "Manager task"));
    state = await rpc("declare", {
      requestId: "manager-declaration",
      taskId,
      performerId: joinerMemberId,
      roomIds: [declarationRoomId],
      minutes: 10,
      performedAt: new Date(Date.now() - 60000).toISOString(),
    });
    const completionId = state.completions.at(-1).id;
    state = await rpc("completion-delete", { id: completionId });
    assert.equal(state.completions.some((entry: any) => entry.id === completionId), false);

    // Replaying the migration does not revoke a newly designated manager.
    await db.exec("reset role");
    await db.exec(await readFile("supabase/migrations/20261220190000_household_managers.sql", "utf8"));
    await identity(joiner);
    state = await snapshot();
    assert.equal(state.canManage, true);

    // A household membership never grants site administration: only a row in
    // private.site_administrators does. The public migration pins no account
    // and never deletes existing rows, so replaying it is safe.
    await identity(joiner);
    assert.equal((await catalog()).isAdmin, false);
    await assert.rejects(() => db.query("select public.task_catalog('save',$1::jsonb)", [JSON.stringify({})]), /forbidden/);
    await db.exec("reset role");
    await db.exec(`insert into private.site_administrators(user_id) values('${joiner}')`);
    await db.exec("reset role");
    await db.exec(await readFile("supabase/migrations/20261220190000_household_managers.sql", "utf8"));
    // Replay preserves existing administrator rows instead of pinning one.
    await identity(joiner);
    assert.equal((await catalog()).isAdmin, true);
    await db.exec("reset role");
    await db.exec(`delete from private.site_administrators where user_id='${joiner}'`);
    await identity(siteAdmin);
    assert.equal((await catalog()).isAdmin, true);
    await db.exec("reset role");
    const administrators = await db.query<{ email: string }>("select u.email from private.site_administrators a join auth.users u on u.id=a.user_id");
    assert.deepEqual(administrators.rows.map((row) => row.email), ["admin@tidykinly.invalid"]);

    await identity(owner);
    await rpc("manager-save", { memberId: joinerMemberId, canManage: false });
    await identity(joiner);
    await assert.rejects(() => rpc("room-icon-save", { id: roomId, icon: "🚪" }), /forbidden/);
    await assert.rejects(() => rpc("task-save", { language: "fr", name: "Forbidden", roomIds: [roomId], configs: {} }), /forbidden/);

    // Revoking the delegation also closes the legacy task-save path.
    await db.exec("reset role");
    await db.exec("begin");
    await db.exec(`select set_config('request.jwt.claim.sub','${joiner}',false);`);
    await assert.rejects(() => db.query(
      "select private.action_v1('task-save',$1::jsonb) data",
      [JSON.stringify({ language: "fr", name: "Forbidden legacy", roomIds: [roomId], difficulty: 2, minutes: 10, factor: 3, frequencyDays: 7 })],
    ), /forbidden/);
    await db.exec("rollback");
  } finally {
    await db.close();
  }
});
