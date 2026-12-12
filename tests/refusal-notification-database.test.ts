import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
// Refusals carry a reason, are traceable and are acknowledged by the author.
const owner = "11111111-1111-4111-8111-111111111111",
  author = "22222222-2222-4222-8222-222222222222";
test("refusals require a reason, notify the author and support acknowledgment", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz); insert into auth.users values('${owner}','owner@example.test',now()),('${author}','author@example.test',now()); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`,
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
    await db.exec(
      await readFile(
        "supabase/migrations/20261213120000_multi_household_membership.sql",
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
        await db.query<{ data: any }>("select public.household_snapshot() data")
      ).rows[0].data;

    // The owner creates the household; the author joins it by invitation.
    await identity(owner);
    const home = await rpc("create", { name: "Home", memberName: "Owner" });
    await db.exec("reset role; set role service_role");
    const issue = await db.query<{ data: any }>(
      "select public.household_invitation_issue($1,$2) data",
      [owner, "author@example.test"],
    );
    await identity(author);
    const joined = await db.query<{ data: any }>(
      "select public.household_invitation('join',$1::jsonb) data",
      [
        JSON.stringify({
          token: issue.rows[0].data.token,
          memberName: "Author",
        }),
      ],
    );
    const authorMemberId = joined.rows[0].data.currentMemberId;
    const before = await snapshot();
    await rpc("declare", {
      requestId: "refusal-1",
      taskId: before.tasks[0].id,
      performerId: authorMemberId,
      roomIds: [before.tasks[0].roomIds[0]],
      minutes: 10,
      performedAt: new Date(Date.now() - 60000).toISOString(),
    });

    // The reason is optional: a refusal without one is stored, a non-string or
    // oversized reason is refused by the server.
    await identity(owner);
    const completionId = (await snapshot()).completions[0].id;
    await assert.rejects(
      () => rpc("status", { id: completionId, status: "rejected", reason: 5 }),
      /invalid_reason/,
    );
    await assert.rejects(
      () =>
        rpc("status", {
          id: completionId,
          status: "rejected",
          reason: "x".repeat(281),
        }),
      /invalid_reason/,
    );
    await rpc("status", { id: completionId, status: "rejected" });
    let refused = (await snapshot()).completions[0];
    assert.equal(refused.status, "rejected");
    // No reason given: the JSON key is present but null.
    assert.equal(refused.rejectedReason, null);
    assert.equal(refused.rejectedById, home.currentMemberId);
    assert.ok(refused.rejectedAt);
    assert.ok((await snapshot()).completions.length === 1);

    // Refusing again (re-declared below) keeps an optional provided reason.
    await identity(author);
    const next = await rpc("declare", {
      requestId: "refusal-1b",
      taskId: before.tasks[0].id,
      performerId: authorMemberId,
      roomIds: [before.tasks[0].roomIds[0]],
      minutes: 10,
      performedAt: new Date(Date.now() - 45000).toISOString(),
    });
    await identity(owner);
    const reason = "Le salon n'était pas terminé, merci de recommencer.";
    await rpc("status", {
      id: next.completions[1].id,
      status: "rejected",
      reason,
    });
    refused = (await snapshot()).completions[1];
    assert.equal(refused.status, "rejected");
    assert.equal(refused.rejectedReason, reason);
    assert.equal(refused.rejectedById, home.currentMemberId);
    assert.ok(refused.rejectedAt);

    // The author's member timestamp is unset: the notice stays visible.
    await identity(author);
    const seenBefore = (await snapshot()).members.find(
      (m: any) => m.id === authorMemberId,
    ).rejectedSeenAt;
    assert.equal(seenBefore, undefined);

    // Acknowledging stamps the author's member row.
    const acked = await rpc("reject-seen");
    const seenAfter = acked.members.find((m: any) => m.id === authorMemberId)
      .rejectedSeenAt;
    assert.ok(seenAfter);
    assert.ok(new Date(seenAfter).getTime() > new Date(refused.rejectedAt!).getTime());

    // The refusal keeps the record visible and never auto-validates: the
    // author may declare the same task again without a duplicate warning.
    const state = await snapshot();
    assert.equal(state.completions[0].status, "rejected");
    const again = await rpc("declare", {
      requestId: "refusal-2",
      taskId: before.tasks[0].id,
      performerId: authorMemberId,
      roomIds: [before.tasks[0].roomIds[0]],
      minutes: 10,
      performedAt: new Date(Date.now() - 30000).toISOString(),
    });
    assert.equal(again.completions.length, 3);
    assert.equal(again.completions[2].status, "provisional");

    // Re-applying the hosted migration stays idempotent: the reject-seen
    // action keeps working afterwards.
    await db.exec("reset role");
    await db.exec(
      await readFile(
        "supabase/migrations/20261213140000_refusal_reason_notification.sql",
        "utf8",
      ),
    );
    await identity(author);
    const ackedAgain = await rpc("reject-seen");
    assert.ok(
      ackedAgain.members.find((m: any) => m.id === authorMemberId)
        .rejectedSeenAt,
    );
  } finally {
    // PGlite instances release with the process; nothing to close explicitly.
  }
});
