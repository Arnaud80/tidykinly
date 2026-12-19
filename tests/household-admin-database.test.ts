import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const owner = "11111111-1111-4111-8111-111111111111";
const joiner = "22222222-2222-4222-8222-222222222222";

test("household admins are designated securely and can delete completions", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz); insert into auth.users values('${owner}','owner@example.test',now()),('${joiner}','joiner@example.test',now()); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`,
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
    ]) {
      await db.exec(await readFile(file, "utf8"));
    }
    const identity = async (id: string) =>
      db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
    const rpc = async (action: string, payload: unknown = {}) =>
      (await db.query<{ data: any }>("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)])).rows[0].data;
    const snapshot = async () =>
      (await db.query<{ data: any }>("select public.household_snapshot() data")).rows[0].data;

    await identity(owner);
    const home = await rpc("create", { name: "Home", memberName: "Owner" });
    const homeId = home.householdId;
    const ownerMemberId = home.currentMemberId;
    await identity(joiner);
    await rpc("create", { name: "Own", memberName: "Joiner" });
    await db.exec("reset role; set role service_role");
    const issue = await db.query<{ data: any }>("select public.household_invitation_issue($1,$2) data", [owner, "joiner@example.test"]);
    await identity(joiner);
    const joined = await db.query<{ data: any }>("select public.household_invitation('join',$1::jsonb) data", [JSON.stringify({ token: issue.rows[0].data.token, memberName: "Joiner" })]);
    const joinerMemberId = joined.rows[0].data.currentMemberId;
    assert.equal(joined.rows[0].data.householdId, homeId);

    await identity(owner);
    let state = await snapshot();
    const declarationInput = {
      taskId: state.tasks[0].id,
      roomIds: [state.tasks[0].roomIds[0]],
      minutes: 10,
      performedAt: new Date(Date.now() - 60000).toISOString(),
    };
    state = await rpc("declare", { ...declarationInput, requestId: "admin-delete-validated", performerId: joinerMemberId });
    const validatedId = state.completions[0].id;
    assert.equal(state.completions[0].status, "validated");

    await assert.rejects(() => rpc("admin-save", { memberId: ownerMemberId, canAdmin: true }), /invalid_admin/);
    state = await rpc("admin-save", { memberId: joinerMemberId, canAdmin: true });
    assert.equal(state.members.find((member: any) => member.id === joinerMemberId).canAdmin, true);
    assert.equal(state.members.find((member: any) => member.id === joinerMemberId).accountLinked, true);

    await identity(joiner);
    state = await snapshot();
    assert.equal(state.canAdmin, true);
    const roomId = state.rooms[0].id;
    const taskId = state.tasks[0].id;
    state = await rpc("room-icon-save", { id: roomId, icon: "🛠️" });
    assert.equal(state.rooms.find((room: any) => room.id === roomId).icon, "🛠️");
    state = await rpc("task-icon-save", { id: taskId, icon: "🧼" });
    assert.equal(state.tasks.find((task: any) => task.id === taskId).icon, "🧼");
    await assert.rejects(() => rpc("task-icon-save", { id: taskId, icon: "" }), /invalid_icon/);
    state = await rpc("completion-delete", { id: validatedId });
    assert.equal(state.completions.length, 0);

    await identity(owner);
    state = await rpc("declare", { ...declarationInput, requestId: "admin-delete-provisional", performerId: ownerMemberId });
    const provisionalId = state.completions[0].id;
    assert.equal(state.completions[0].status, "provisional");
    await identity(joiner);
    state = await rpc("completion-delete", { id: provisionalId });
    assert.equal(state.completions.length, 0);

    await identity(owner);
    await rpc("admin-save", { memberId: joinerMemberId, canAdmin: false });
    state = await rpc("declare", { ...declarationInput, requestId: "admin-delete-forbidden", performerId: ownerMemberId });
    const forbiddenId = state.completions[0].id;
    await identity(joiner);
    await assert.rejects(() => rpc("completion-delete", { id: forbiddenId }), /forbidden/);
    await assert.rejects(() => rpc("room-icon-save", { id: roomId, icon: "🚪" }), /forbidden/);
    await identity(owner);
    state = await rpc("completion-delete", { id: forbiddenId });
    assert.equal(state.completions.length, 0);
  } finally {
    await db.close();
  }
});
