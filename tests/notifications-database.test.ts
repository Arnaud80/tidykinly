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

test("persistent notifications, preferences, scheduling and delivery isolation", async (t) => {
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
  // Direct fixture DML uses the embedding superuser; authenticated denial is
  // tested separately. Worker RPCs also run here against the real functions.
  const service = async () => db.exec("reset role");
  const query = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows;
  const householdAction = async (action: string, payload: unknown = {}) => (await query("select public.household_action($1,$2::jsonb) data", [action, JSON.stringify(payload)]))[0].data;
  const preferences = async () => (await query("select public.notification_preferences() data"))[0].data;
  const savePreferences = async (value: unknown) => (await query("select public.notification_preferences_save($1::jsonb) data", [JSON.stringify(value)]))[0].data;
  const fullPreferences = (overrides: Record<string, unknown> = {}) => ({
    dailyApp: true, dailyEmail: true, rankingApp: true, weeklyEmail: true,
    monthlyEmail: true, yearlyEmail: true, language: "fr", ...overrides,
  });
  let home: any;
  let memberId: string;
  let completionId: string;
  let weekly: any;
  let notificationId: string;
  let deliveryId: string;

  await t.test("defaults, validated preferences, manager schedule and private tables", async () => {
    await identity(owner);
    home = await householdAction("create", { name: "Home", memberName: "Owner" });
    memberId = home.currentMemberId;
    const initial = await preferences();
    assert.equal(initial.dailyApp, true);
    assert.equal(initial.dailyEmail, true);
    assert.equal(initial.rankingApp, true);
    assert.equal(initial.weeklyEmail, true);
    assert.equal(initial.schedule.dailyHour, 18);
    assert.equal(initial.schedule.weeklyWeekday, 1);
    assert.equal(initial.schedule.weeklyHour, 9);
    assert.equal(initial.canManage, true);

    const saved = await savePreferences(fullPreferences({ dailyEmail: false, language: "en" }));
    assert.equal(saved.dailyEmail, false);
    assert.equal(saved.language, "en");
    await assert.rejects(() => savePreferences(fullPreferences({ dailyApp: "yes" })), /invalid_preferences/);
    await assert.rejects(() => savePreferences(fullPreferences({ language: "de" })), /invalid_language/);

    const schedule = await query("select public.notification_schedule_save($1::jsonb) data", [JSON.stringify({ dailyHour: 19, dailyMinute: 30, weeklyWeekday: 1, weeklyHour: 9, weeklyMinute: 0 })]);
    assert.equal(schedule[0].data.schedule.dailyHour, 19);
    assert.equal(schedule[0].data.schedule.dailyMinute, 30);
    await assert.rejects(() => query("select public.notification_schedule_save($1::jsonb) data", [JSON.stringify({ dailyHour: 24, dailyMinute: 0, weeklyWeekday: 1, weeklyHour: 9, weeklyMinute: 0 })]), /invalid_schedule/);
    await assert.rejects(() => query("select public.notification_schedule_save($1::jsonb) data", [JSON.stringify({ dailyHour: null, dailyMinute: 0, weeklyWeekday: 1, weeklyHour: 9, weeklyMinute: 0 })]), /invalid_schedule/);

    await service();
    await db.exec(`update private.memberships set role='adult',can_manage=false where id='${memberId}'`);
    await identity(owner);
    await assert.rejects(() => query("select public.notification_schedule_save($1::jsonb) data", [JSON.stringify({ dailyHour: 18, dailyMinute: 0, weeklyWeekday: 1, weeklyHour: 9, weeklyMinute: 0 })]), /forbidden/);
    await service();
    await db.exec(`update private.memberships set role='owner' where id='${memberId}'`);
    await identity(owner);
    await assert.rejects(() => query("select * from private.notifications"), /permission denied/);
    await assert.rejects(() => query("select public.worker_due_candidates(now())"), /permission denied/);
  });

  await t.test("creation journal survives deletion and due candidates respect local time", async () => {
    await identity(owner);
    const before = (await query("select public.household_snapshot() data"))[0].data;
    const declared = await householdAction("declare", {
      requestId: "notification-1", taskId: before.tasks[0].id,
      performerId: memberId, roomIds: [before.tasks[0].roomIds[0]],
      performedAt: new Date().toISOString(),
    });
    completionId = declared.completions.at(-1).id;
    await service();
    let events = await query("select event_type from private.completion_events where completion_id=$1 order by event_id", [completionId]);
    assert.deepEqual(events.map((row) => row.event_type), ["created"]);
    await query("update private.completion_events set created_at='2026-12-28T12:00:00Z' where completion_id=$1 and event_type='created'", [completionId]);
    await identity(owner);
    await householdAction("completion-delete", { id: completionId });
    await service();
    events = await query("select event_type from private.completion_events where completion_id=$1 order by event_id", [completionId]);
    assert.deepEqual(events.map((row) => row.event_type), ["created"]);

    let candidates = await query("select public.worker_due_candidates($1) data", ["2026-12-28T18:30:00Z"]);
    assert.ok(!candidates[0].data.some((item: any) => item.kind === "daily"), "a deleted creation still counts as entered");
    candidates = await query("select public.worker_due_candidates($1) data", ["2026-12-29T18:30:00Z"]);
    assert.ok(candidates[0].data.some((item: any) => item.kind === "daily" && item.periodKey === "2026-12-29"));

    const withChild = await householdAction("member", { name: "Child", role: "child" });
    const childId = withChild.members.find((member: any) => member.name === "Child").id;
    assert.ok(!(await query("select public.worker_due_candidates($1) data", ["2026-12-28T07:59:00Z"]))[0].data.some((item: any) => item.kind === "weekly"));
    const monday = await query("select public.worker_due_candidates($1) data", ["2026-12-28T08:00:00Z"]);
    weekly = monday[0].data.find((item: any) => item.kind === "weekly");
    assert.ok(weekly);
    assert.equal(weekly.periodKey, "2026-12-21");
    assert.equal(weekly.timezone, "Europe/Paris");
    assert.equal(weekly.state.name, "Home");
    assert.equal(weekly.state.members.find((member: any) => member.id === memberId).accountLinked, true);
    assert.equal(weekly.state.members.find((member: any) => member.id === childId).accountLinked, false);

    const newYear = await query("select public.worker_due_candidates($1) data", ["2024-01-01T08:00:00Z"]);
    const kinds = newYear[0].data.map((item: any) => item.kind);
    assert.ok(kinds.includes("weekly") && kinds.includes("monthly") && kinds.includes("yearly"));
  });

  await t.test("atomic generation, read state, snapshots and cross-account isolation", async () => {
    const payload = { version: 1, householdId: home.householdId, householdName: "Home", timezone: "Europe/Paris", period: { kind: "weekly", key: weekly.periodKey }, generatedAt: "2026-12-28T08:00:00Z", ranking: [], unlinkedMembers: [{ name: "Child", minutes: 30 }] };
    await service();
    const args = [
      JSON.stringify([{ membershipId: memberId, kind: "ranking", periodKey: weekly.periodKey, payload }]),
      JSON.stringify([{ membershipId: memberId, kind: "weekly", periodKey: weekly.periodKey, language: "en", payload }]),
    ];
    let saved = await query("select public.worker_save_generated($1::jsonb,$2::jsonb) data", args);
    assert.deepEqual(saved[0].data, { notifications: 1, deliveries: 1 });
    saved = await query("select public.worker_save_generated($1::jsonb,$2::jsonb) data", args);
    assert.deepEqual(saved[0].data, { notifications: 0, deliveries: 0 });
    await assert.rejects(() => query("select public.worker_save_generated($1::jsonb,$2::jsonb) data", [JSON.stringify([{ membershipId: memberId, kind: "ranking", periodKey: "bad", payload: { ...payload, version: 2 } }]), "[]"]), /invalid_notification/);

    const rows = await query("select id from private.notifications where membership_id=$1", [memberId]);
    notificationId = rows[0].id;
    const deliveryRows = await query("select id from private.email_deliveries where membership_id=$1 and kind='weekly'", [memberId]);
    deliveryId = deliveryRows[0].id;
    await identity(owner);
    const list = await query("select public.notifications_list() data");
    assert.equal(list[0].data.length, 1);
    assert.equal(list[0].data[0].id, notificationId);
    assert.equal(list[0].data[0].payload.unlinkedMembers.length, 1);
    assert.equal((await query("select public.notification_set_read($1,true) data", [notificationId]))[0].data, true);
    assert.ok((await query("select public.notifications_list() data"))[0].data[0].readAt);
    assert.ok((await query("select public.notification_snapshot('app',$1) data", [notificationId]))[0].data);

    await identity(other);
    assert.equal((await query("select public.notification_set_read($1,true) data", [notificationId]))[0].data, false);
    assert.equal((await query("select public.notification_snapshot('app',$1) data", [notificationId]))[0].data, null);
    assert.equal((await query("select public.notifications_list() data"))[0].data.length, 0);
  });

  await t.test("delivery claim, success, opt-out suppression and replay", async () => {
    await service();
    const claimed = await query("select public.worker_claim_deliveries(20) data");
    assert.equal(claimed[0].data.length, 1);
    assert.equal(claimed[0].data[0].id, deliveryId);
    assert.equal(claimed[0].data[0].status, "sending");
    assert.equal(claimed[0].data[0].attempts, 1);
    assert.equal((await query("select public.worker_finish_delivery($1,true,null) data", [deliveryId]))[0].data, true);
    assert.equal((await query("select status from private.email_deliveries where id=$1", [deliveryId]))[0].status, "sent");
    assert.equal((await query("select public.worker_claim_deliveries(20) data"))[0].data.length, 0);
    await identity(owner);
    assert.equal((await query("select public.notification_snapshot('email',$1) data", [deliveryId]))[0].data.kind, "weekly");
    await identity(other);
    assert.equal((await query("select public.notification_snapshot('email',$1) data", [deliveryId]))[0].data, null);

    // A second period is suppressed when the current server-side preference is off.
    await service();
    const monthlyPayload = { version: 1, householdId: home.householdId, householdName: "Home", timezone: "Europe/Paris", period: { kind: "monthly", key: "2026-12" }, generatedAt: "2027-01-01T08:00:00Z", ranking: [] };
    await query("select public.worker_save_generated('[]'::jsonb,$1::jsonb) data", [JSON.stringify([{ membershipId: memberId, kind: "monthly", periodKey: "2026-12", payload: monthlyPayload }])]);
    await identity(owner);
    await savePreferences(fullPreferences({ monthlyEmail: false, language: "en" }));
    await service();
    assert.equal((await query("select public.worker_claim_deliveries(20) data"))[0].data.length, 0);
    assert.equal((await query("select status from private.email_deliveries where membership_id=$1 and kind='monthly'", [memberId]))[0].status, "suppressed");

    await db.exec("reset role");
    await db.exec(await readFile("supabase/migrations/20261227190000_notifications_recap.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261227223000_notification_language_default.sql", "utf8"));
    await identity(owner);
    assert.equal((await preferences()).monthlyEmail, false);
    assert.equal((await query("select public.notifications_list() data"))[0].data.length, 1);
  });

  await t.test("manager-only details are redacted after demotion at read and claim time", async () => {
    await service();
    const yearlyPayload = { version: 1, householdId: home.householdId, householdName: "Home", timezone: "Europe/Paris", period: { kind: "yearly", key: "2026" }, generatedAt: "2027-01-01T08:00:00Z", ranking: [], unlinkedMembers: [{ name: "Child", minutes: 30 }] };
    await query("select public.worker_save_generated('[]'::jsonb,$1::jsonb) data", [JSON.stringify([{ membershipId: memberId, kind: "yearly", periodKey: "2026", payload: yearlyPayload }])]);
    const yearlyId = (await query("select id from private.email_deliveries where membership_id=$1 and kind='yearly'", [memberId]))[0].id;
    await query("update private.memberships set role='adult',can_manage=false where id=$1", [memberId]);
    await identity(owner);
    const list = await query("select public.notifications_list() data");
    assert.deepEqual(list[0].data[0].payload.unlinkedMembers, []);
    assert.deepEqual((await query("select public.notification_snapshot('app',$1) data", [notificationId]))[0].data.payload.unlinkedMembers, []);
    await service();
    const claimed = await query("select public.worker_claim_deliveries(20) data");
    assert.equal(claimed[0].data.length, 1);
    assert.equal(claimed[0].data[0].id, yearlyId);
    assert.deepEqual(claimed[0].data[0].payload.unlinkedMembers, []);
    await query("select public.worker_finish_delivery($1,true,null)", [yearlyId]);
    await identity(owner);
    assert.deepEqual((await query("select public.notification_snapshot('email',$1) data", [yearlyId]))[0].data.payload.unlinkedMembers, []);
    await service();
    await query("update private.memberships set role='owner' where id=$1", [memberId]);
  });

  await t.test("claim preserves the stored language when user settings are absent", async () => {
    await service();
    await query("delete from private.user_settings where user_id=$1", [owner]);
    const payload = { version: 1, householdId: home.householdId, householdName: "Home", timezone: "Europe/Paris", period: { kind: "yearly", key: "2025" }, generatedAt: "2026-01-01T08:00:00Z", ranking: [] };
    await query("select public.worker_save_generated('[]'::jsonb,$1::jsonb) data", [JSON.stringify([{ membershipId: memberId, kind: "yearly", periodKey: "2025", language: "en", payload }])]);
    const id = (await query("select id from private.email_deliveries where membership_id=$1 and kind='yearly' and period_key='2025'", [memberId]))[0].id;
    const claimed = await query("select public.worker_claim_deliveries(20) data");
    assert.equal(claimed[0].data.length, 1);
    assert.equal(claimed[0].data[0].id, id);
    assert.equal(claimed[0].data[0].language, "en");
    await query("select public.worker_finish_delivery($1,true,null)", [id]);
    await identity(owner);
    await query("select public.notification_language_save('en') data");
  });

  await t.test("Auth metadata is the fallback only without an explicit language", async () => {
    await identity(other);
    const englishHome = await householdAction("create", { name: "English Home", memberName: "Other" });
    const englishMemberId = englishHome.currentMemberId;
    assert.equal((await preferences()).language, "en");
    await service();
    assert.equal((await query("select language from private.user_settings where user_id=$1", [other]))[0].language, null);
    const languageColumn = (await query("select is_nullable,column_default from information_schema.columns where table_schema='private' and table_name='user_settings' and column_name='language'"))[0];
    assert.equal(languageColumn.is_nullable, "YES");
    assert.equal(languageColumn.column_default, null);

    const candidates = await query("select public.worker_due_candidates($1) data", ["2026-12-28T08:00:00Z"]);
    const candidate = candidates[0].data.find((item: any) => item.membershipId === englishMemberId && item.kind === "weekly");
    assert.equal(candidate.language, "en");
    const payload = { version: 1, householdId: englishHome.householdId, householdName: "English Home", timezone: "Europe/Paris", period: { kind: "yearly", key: "2025" }, generatedAt: "2026-01-01T08:00:00Z", ranking: [] };
    await query("select public.worker_save_generated('[]'::jsonb,$1::jsonb) data", [JSON.stringify([{ membershipId: englishMemberId, kind: "yearly", periodKey: "2025", payload }])]);
    const delivery = (await query("select id,language from private.email_deliveries where membership_id=$1 and kind='yearly' and period_key='2025'", [englishMemberId]))[0];
    assert.equal(delivery.language, "en");
    const claimed = await query("select public.worker_claim_deliveries(20) data");
    assert.equal(claimed[0].data.find((item: any) => item.id === delivery.id).language, "en");
    await query("select public.worker_finish_delivery($1,true,null)", [delivery.id]);

    await identity(other);
    await query("select public.notification_language_save('fr')");
    assert.equal((await preferences()).language, "fr");
    await service();
    const frPayload = { ...payload, period: { kind: "yearly", key: "2024" } };
    await query("select public.worker_save_generated('[]'::jsonb,$1::jsonb) data", [JSON.stringify([{ membershipId: englishMemberId, kind: "yearly", periodKey: "2024", language: "en", payload: frPayload }])]);
    const frDelivery = (await query("select id,language from private.email_deliveries where membership_id=$1 and kind='yearly' and period_key='2024'", [englishMemberId]))[0];
    assert.equal(frDelivery.language, "fr");
    const frClaimed = await query("select public.worker_claim_deliveries(20) data");
    assert.equal(frClaimed[0].data.find((item: any) => item.id === frDelivery.id).language, "fr");
    await query("select public.worker_finish_delivery($1,true,null)", [frDelivery.id]);
    await db.exec(await readFile("supabase/migrations/20261227190000_notifications_recap.sql", "utf8"));
    await db.exec(await readFile("supabase/migrations/20261227223000_notification_language_default.sql", "utf8"));
    assert.equal((await query("select language from private.email_deliveries where id=$1", [frDelivery.id]))[0].language, "fr");
    await identity(other);
    assert.equal((await preferences()).language, "fr");
  });

  await db.close();
});
