import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const schemaFiles = [
  "schema.sql", "translations.sql", "invitations.sql", "task-rooms.sql",
  "room-type-catalog.sql", "retire-house-illustrations.sql", "mascot-cleanup.sql",
  "account-profile.sql", "migrations/20261212120000_task_effort.sql",
  "migrations/20261212160000_validator_completion_corrections.sql",
  "migrations/20261213120000_multi_household_membership.sql",
  "migrations/20261213140000_refusal_reason_notification.sql",
  "migrations/20261226190000_task_config_security.sql",
  "migrations/20261212220000_declaration_comfort.sql",
  "migrations/20261219160000_household_admin_completion.sql",
  "household-managers.sql",
  "migrations/20261226105500_household_manager_task_save.sql",
  "migrations/20261226123000_task_icon_actions.sql",
  "migrations/20261226143000_single_character_icons.sql",
  "migrations/20261226190000_task_config_security.sql", "migrations/20261227190000_notifications_recap.sql",
  "migrations/20261227223000_notification_language_default.sql",
  "migrations/20261228000000_household_manager_legacy_flag_cleanup.sql",
  "migrations/20261229000000_notifications_push.sql",
];

test("web push subscriptions, deliveries and worker isolation", async (t) => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}'::jsonb);
    insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values
     ('${owner}','owner@example.test',now(),'{"language":"fr"}'),
     ('${other}','other@example.test',now(),'{"language":"en"}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
  for (const file of schemaFiles) await db.exec(await readFile(`supabase/${file}`, "utf8"));

  const identity = async (id: string) => db.exec(`reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`);
  const service = async () => db.exec("reset role");
  const query = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
  const householdAction = async (action: string, payload: unknown = {}) => (await query("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)]))[0].data;

  let memberId = "";
  let householdId = "";

  await t.test("subscriptions are private to their owner and validated", async () => {
    await identity(owner);
    const saved = await query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/owner-1", "p256dh-owner", "auth-owner"]);
    assert.equal(saved[0].data, true);
    let status = await query("select public.push_subscriptions_status() data");
    assert.equal(status[0].data.count, 1);

    // Same endpoint owned by someone else is refused, not reassigned.
    await identity(other);
    await assert.rejects(() => query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/owner-1", "x", "y"]), /subscription_conflict/);
    await query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/other-1", "p256dh-other", "auth-other"]);
    status = await query("select public.push_subscriptions_status() data");
    assert.equal(status[0].data.count, 1);
    // One user cannot remove another user's subscription.
    const removed = await query("select public.push_subscription_remove($1) data", ["https://push.example.test/owner-1"]);
    assert.equal(removed[0].data, false);

    // Validation: https endpoints only, bounded key material.
    await assert.rejects(() => query("select public.push_subscription_save($1,$2,$3) data", ["http://insecure.example.test/x", "k", "a"]), /invalid_subscription/);
    await assert.rejects(() => query("select public.push_subscription_save($1,$2,$3) data", [null, "k", "a"]), /invalid_subscription/);
    await assert.rejects(() => query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/long", "", "a"]), /invalid_subscription/);

    // Direct table reads and worker functions stay denied for authenticated.
    await assert.rejects(() => query("select * from private.push_subscriptions"), /permission denied/);
    await assert.rejects(() => query("select * from private.push_deliveries"), /permission denied/);
    await assert.rejects(() => query("select public.worker_claim_push_deliveries(10)"), /permission denied/);
    await assert.rejects(() => query("select public.worker_save_push_generated('[]'::jsonb)"), /permission denied/);
    await assert.rejects(() => query("select public.worker_push_subscriptions($1) data", [owner]), /permission denied/);

    await identity(owner);
    const own = await query("select public.push_subscription_remove($1) data", ["https://push.example.test/owner-1"]);
    assert.equal(own[0].data, true);
    status = await query("select public.push_subscriptions_status() data");
    assert.equal(status[0].data.count, 0);
  });

  await t.test("push deliveries mirror app notifications, preferences and language", async () => {
    await identity(owner);
    const home = await householdAction("create", { name: "Home", memberName: "Owner" });
    memberId = home.currentMemberId;
    householdId = home.householdId;
    const payload = (periodKey: string) => ({
      version: 1, householdId, householdName: "Home", timezone: "Europe/Paris",
      period: { kind: "daily", key: periodKey, start: periodKey, end: periodKey },
      generatedAt: "2026-12-29T18:00:00.000Z",
      recipient: { membershipId: memberId, name: "Owner" },
    });
    const saveNotification = async (periodKey: string) => query("select public.worker_save_generated($1::jsonb,$2::jsonb) data", [
      JSON.stringify([{ membershipId: memberId, kind: "daily", periodKey, payload: payload(periodKey) }]), "[]",
    ]);
    const savePush = async (periodKey: string, language = "fr") => query("select public.worker_save_push_generated($1::jsonb) data", [
      JSON.stringify([{ membershipId: memberId, kind: "daily", periodKey, language, payload: payload(periodKey) }]),
    ]);

    await service();
    // No subscription yet: the app notification is saved but no push delivery.
    await saveNotification("2026-12-29");
    let saved = await savePush("2026-12-29");
    assert.equal(saved[0].data.push, 0);
    let rows = await query("select count(*)::int count from private.push_deliveries");
    assert.equal(rows[0].count, 0);

    // With a subscription the push delivery appears, linked to the notification.
    await identity(owner);
    await query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/owner-1", "p256dh-owner", "auth-owner"]);
    await service();
    saved = await savePush("2026-12-29");
    assert.equal(saved[0].data.push, 1);
    rows = await query("select d.kind,d.period_key,d.language,d.status,d.notification_id,n.id as expected_id,d.idempotency_key from private.push_deliveries d left join private.notifications n on n.membership_id=d.membership_id and n.kind=d.kind and n.period_key=d.period_key");
    assert.equal(rows.length, 1);
    assert.equal(rows[0].kind, "daily");
    assert.equal(rows[0].period_key, "2026-12-29");
    assert.equal(rows[0].language, "fr");
    assert.equal(rows[0].status, "pending");
    assert.equal(rows[0].notification_id, rows[0].expected_id);
    assert.ok(rows[0].notification_id, "push delivery links the mirrored notification");
    assert.equal(rows[0].idempotency_key, `tidykinly/push/${memberId}/daily/2026-12-29`);

    // Replay is idempotent.
    saved = await savePush("2026-12-29");
    assert.equal(saved[0].data.push, 0);
    rows = await query("select count(*)::int count from private.push_deliveries");
    assert.equal(rows[0].count, 1);

    // The app preference gates push like it gates the in-app channel.
    await identity(owner);
    await query("select public.notification_preferences_save($1::jsonb) data", [JSON.stringify({ dailyApp: false, dailyEmail: true, rankingApp: true, weeklyEmail: true, monthlyEmail: true, yearlyEmail: true, language: "fr" })]);
    await service();
    saved = await savePush("2026-12-30");
    assert.equal(saved[0].data.push, 0);
    await identity(owner);
    await query("select public.notification_preferences_save($1::jsonb) data", [JSON.stringify({ dailyApp: true, dailyEmail: true, rankingApp: true, weeklyEmail: true, monthlyEmail: true, yearlyEmail: true, language: "en" })]);
    await service();
    await saveNotification("2026-12-30");
    saved = await savePush("2026-12-30", "en");
    assert.equal(saved[0].data.push, 1);
    rows = await query("select language from private.push_deliveries where period_key='2026-12-30'");
    assert.equal(rows[0].language, "en");

    // Invalid items are refused loudly.
    await assert.rejects(() => query("select public.worker_save_push_generated($1::jsonb) data", [JSON.stringify([{ membershipId: memberId, kind: "weekly", periodKey: "2026-12-21", payload: payload("2026-12-21") }])]), /invalid_push_delivery/);
    await assert.rejects(() => query("select public.worker_save_push_generated($1::jsonb) data", [JSON.stringify([{ membershipId: "not-a-uuid", kind: "daily", periodKey: "2026-12-30", payload: payload("2026-12-30") }])]), /invalid_membership/);
  });

  await t.test("claim, finish, dead-subscription suppress and target listing", async () => {
    await service();
    let claimed = await query("select public.worker_claim_push_deliveries(50) data");
    assert.equal(claimed[0].data.length, 2);
    const first = claimed[0].data.find((item: any) => item.period_key === "2026-12-29");
    assert.equal(first.status, "sending");
    assert.equal(first.attempts, 1);
    assert.ok(first.locked_until);

    // Targets are listed for the service role only.
    const targets = await query("select public.worker_push_subscriptions($1) data", [owner]);
    assert.equal(targets[0].data.length, 1);
    assert.equal(targets[0].data[0].endpoint, "https://push.example.test/owner-1");
    assert.ok(targets[0].data[0].p256dh);

    const finished = await query("select public.worker_finish_push_delivery($1,$2,$3) data", [first.id, true, null]);
    assert.equal(finished[0].data, true);
    let rows = await query("select status,sent_at from private.push_deliveries where id=$1", [first.id]);
    assert.equal(rows[0].status, "sent");
    assert.ok(rows[0].sent_at);

    // A failed delivery returns to pending with a bounded backoff.
    const second = claimed[0].data.find((item: any) => item.period_key === "2026-12-30");
    await query("select public.worker_finish_push_delivery($1,$2,$3) data", [second.id, false, "push_failed"]);
    rows = await query("select status,attempts,last_error from private.push_deliveries where id=$1", [second.id]);
    assert.equal(rows[0].status, "pending");
    assert.equal(rows[0].attempts, 1);
    assert.equal(rows[0].last_error, "push_failed");

    // Removing the last subscription suppresses the retry at claim time
    // (the failure backoff is expired first to simulate time passing).
    await query("update private.push_deliveries set locked_until=now()-interval '1 minute' where id=$1", [second.id]);
    await identity(owner);
    await query("select public.push_subscription_remove($1) data", ["https://push.example.test/owner-1"]);
    await service();
    claimed = await query("select public.worker_claim_push_deliveries(50) data");
    assert.equal(claimed[0].data.length, 0);
    rows = await query("select status from private.push_deliveries where id=$1", [second.id]);
    assert.equal(rows[0].status, "suppressed");

    // Touch updates last_seen_at for live subscriptions.
    await identity(other);
    await query("select public.push_subscription_save($1,$2,$3) data", ["https://push.example.test/other-1", "p256dh-other", "auth-other"]);
    await service();
    const otherTargets = await query("select public.worker_push_subscriptions($1) data", [other]);
    const touched = await query("select public.worker_push_subscription_touch($1) data", [otherTargets[0].data[0].id]);
    assert.equal(touched[0].data, true);
    const removedTarget = await query("select public.worker_push_subscription_remove($1) data", [otherTargets[0].data[0].id]);
    assert.equal(removedTarget[0].data, true);
    const afterRemoval = await query("select public.worker_push_subscriptions($1) data", [other]);
    assert.equal(afterRemoval[0].data.length, 0);
  });

  await db.close();
});
