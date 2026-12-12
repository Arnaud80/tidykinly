import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
// One account manages its own household and takes part in another one.
const owner = "11111111-1111-4111-8111-111111111111",
  joiner = "22222222-2222-4222-8222-222222222222";
test("multi-household membership, active household switching and isolation", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz); insert into auth.users values('${owner}','owner@example.test',now()),('${joiner}','joiner@example.test',now()); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
    );
    await db.exec(await readFile("supabase/schema.sql", "utf8"));
    await db.exec(await readFile("supabase/invitations.sql", "utf8"));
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
    const snapshot = async () =>
      (
        await db.query<{ data: any }>(
          "select public.household_snapshot() data",
        )
      ).rows[0].data;

    // The owner creates their household; the snapshot lists it.
    await identity(owner);
    const home = await rpc("create", { name: "Home", memberName: "Owner" });
    const homeId = home.householdId;
    assert.deepEqual(home.households, [
      {
        householdId: homeId,
        name: "Home",
        role: "owner",
        currentMemberId: home.currentMemberId,
      },
    ]);
    // Creating a second household is refused to an account that already owns one.
    await assert.rejects(
      () => rpc("create", { name: "Second", memberName: "Owner" }),
      /already_owner/,
    );

    // The joiner owns a household too, then joins the owner's household.
    await identity(joiner);
    const own = await rpc("create", { name: "Own", memberName: "Joiner" });
    const ownId = own.householdId;
    await db.exec("reset role; set role service_role");
    const issue = await db.query<{ data: any }>(
      "select public.household_invitation_issue($1,$2) data",
      [owner, "joiner@example.test"],
    );
    await identity(joiner);
    const joined = await db.query<{ data: any }>(
      "select public.household_invitation('join',$1::jsonb) data",
      [
        JSON.stringify({
          token: issue.rows[0].data.token,
          memberName: "Joiner",
        }),
      ],
    );
    // The joined household becomes the active one and the list holds both.
    const joinedState = joined.rows[0].data;
    assert.equal(joinedState.householdId, homeId);
    assert.deepEqual(
      joinedState.households.map((h: any) => h.name).sort(),
      ["Home", "Own"],
    );
    assert.equal(
      joinedState.currentMemberId,
      joinedState.households.find((h: any) => h.name === "Home").currentMemberId,
    );

    // Actions target the active household: a declaration lands in Home only.
    const before = await snapshot();
    const declared = await rpc("declare", {
      requestId: "multi-house-1",
      taskId: before.tasks[0].id,
      performerId: joinedState.currentMemberId,
      roomIds: [before.tasks[0].roomIds[0]],
      minutes: 10,
      performedAt: new Date(Date.now() - 60000).toISOString(),
    });
    assert.equal(declared.completions.length, 1);

    // Switching back to the joiner's own household isolates the data.
    const ownState = await db.query<{ data: any }>(
      "select public.household_switch($1) data",
      [ownId],
    );
    const ownSnapshot = ownState.rows[0].data;
    assert.equal(ownSnapshot.householdId, ownId);
    assert.equal(ownSnapshot.name, "Own");
    assert.deepEqual(ownSnapshot.completions, []);
    assert.equal(ownSnapshot.households.length, 2);
    assert.equal(
      ownSnapshot.currentMemberId,
      ownSnapshot.households.find((h: any) => h.name === "Own").currentMemberId,
    );

    // A non-member household is refused, and switching back restores Home data.
    await assert.rejects(
      () => db.query("select public.household_switch('00000000-0000-4000-8000-000000000000')"),
      /not_member/,
    );
    const back = (await db.query<{ data: any }>("select public.household_switch($1) data", [homeId])).rows[0].data;
    assert.equal(back.completions.length, 1);

    // The patch loop rewrites legacy bodies that still resolve one row per user.
    await db.exec(
      "reset role; create or replace function private.legacy_probe() returns uuid language plpgsql security definer set search_path='' as $$ declare m private.memberships; begin select * into m from private.memberships where user_id=auth.uid(); return m.household_id; end $$;",
    );
    await db.exec(
      await readFile(
        "supabase/migrations/20261213120000_multi_household_membership.sql",
        "utf8",
      ),
    );
    await identity(joiner);
    const probe = await db.query<{ data: string }>(
      "select private.legacy_probe() data",
    );
    // The active household selection (Home) wins over the owned household.
    assert.equal(probe.rows[0].data, homeId);
  } finally {
    // PGlite instances release with the process; nothing to close explicitly.
  }
});
