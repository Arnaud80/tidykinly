import { test } from "node:test";
import assert from "node:assert/strict";
import { createCronNotificationsHandler } from "../server/cron-notifications.mjs";

function fakeRes() {
  const res = {
    statusCode: 0,
    body: "" as string,
    headers: {} as Record<string, string>,
    setHeader(name: string, value: string) { res.headers[name] = value; },
    end(body: string) { res.body = body; },
  };
  return res;
}

function fakeReq(overrides: Record<string, unknown> = {}) {
  return { method: "GET", headers: {}, url: "/api/cron-notifications", ...overrides } as any;
}

const productionEnv = {
  NODE_ENV: "production",
  VERCEL_ENV: "production",
  CRON_SECRET: "cron-secret",
  VAPID_PUBLIC_KEY: "public",
  VAPID_PRIVATE_KEY: "private",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SECRET_KEY: "service-secret",
  ALLOW_EXTERNAL_NOTIFICATIONS: "true",
  APP_ORIGIN: "https://app.example.test",
  RESEND_API_KEY: "resend-secret",
  NOTIFICATION_FROM: "Tidykinly <hello@example.test>",
};

const okSummary = { candidates: 0, notifications: 0, deliveries: 0, pushDeliveries: 0, claimed: 0, sent: 0, failed: 0, pushClaimed: 0, pushSent: 0, pushFailed: 0, pushSimulated: 0, generationErrors: 0, errors: [] };

test("cron route refuses non-GET methods", async () => {
  const handler = createCronNotificationsHandler(productionEnv, { dispatch: async () => okSummary });
  const res = fakeRes();
  await handler(fakeReq({ method: "POST" }), res);
  assert.equal(res.statusCode, 405);
});

test("cron route fails closed in production without CRON_SECRET", async () => {
  let called = false;
  const handler = createCronNotificationsHandler({ ...productionEnv, CRON_SECRET: "" }, { dispatch: async () => { called = true; return okSummary; } });
  const res = fakeRes();
  await handler(fakeReq(), res);
  assert.equal(res.statusCode, 503);
  assert.match(res.body, /cron_secret_missing/);
  assert.equal(called, false);
});

test("cron route rejects a wrong or missing bearer secret", async () => {
  let called = false;
  const handler = createCronNotificationsHandler(productionEnv, { dispatch: async () => { called = true; return okSummary; } });
  for (const authorization of ["Bearer wrong", ""]) {
    const res = fakeRes();
    await handler(fakeReq({ headers: { authorization } }), res);
    assert.equal(res.statusCode, 401);
  }
  assert.equal(called, false);
});

test("cron route runs the dispatch with a valid secret and reports push misconfiguration", async () => {
  const calls: any[] = [];
  const handler = createCronNotificationsHandler(productionEnv, { dispatch: async (args: any) => { calls.push(args); return okSummary; } });
  const res = fakeRes();
  await handler(fakeReq({ headers: { authorization: "Bearer cron-secret" } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].dryRun, false);
  assert.match(res.body, /"ok":true/);

  const noVapid = createCronNotificationsHandler({ ...productionEnv, VAPID_PUBLIC_KEY: "", VAPID_PRIVATE_KEY: "" }, { dispatch: async () => okSummary });
  const refused = fakeRes();
  await noVapid(fakeReq({ headers: { authorization: "Bearer cron-secret" } }), refused);
  assert.equal(refused.statusCode, 503);
  assert.match(refused.body, /push_unavailable/);
});

test("cron route dryRun forwards the flag and stays read-only", async () => {
  const calls: any[] = [];
  const handler = createCronNotificationsHandler(productionEnv, { dispatch: async (args: any) => { calls.push(args); return { ...okSummary, dryRun: true, candidates: 3 }; } });
  const res = fakeRes();
  await handler(fakeReq({ headers: { authorization: "Bearer cron-secret" }, url: "/api/cron-notifications?dryRun=1" }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(calls[0].dryRun, true);
  assert.match(res.body, /"dryRun":true/);
  assert.match(res.body, /"candidates":3/);
});

test("cron route emails an execution report only for real external runs", async () => {
  const requests: { url: string; options: any }[] = [];
  const fetcher = async (url: string, options: any) => { requests.push({ url, options }); return { ok: true }; };
  const reportEnv = { ...productionEnv, NOTIFICATION_REPORT_TO: "owner@example.test" };
  const handler = createCronNotificationsHandler(reportEnv, { dispatch: async () => okSummary, fetcher });
  const res = fakeRes();
  await handler(fakeReq({ headers: { authorization: "Bearer cron-secret" } }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "https://api.resend.com/emails");
  const body = JSON.parse(requests[0].options.body);
  assert.deepEqual(body.to, ["owner@example.test"]);
  assert.match(body.subject, /notification dispatch/);

  // Dry-run never reports.
  requests.length = 0;
  const dry = fakeRes();
  await handler(fakeReq({ headers: { authorization: "Bearer cron-secret" }, url: "/api/cron-notifications?dryRun=1" }), dry);
  assert.equal(requests.length, 0);

  // Without the external-sending flag (local preprod posture) nothing is sent.
  const localHandler = createCronNotificationsHandler({ ...reportEnv, ALLOW_EXTERNAL_NOTIFICATIONS: "false" }, { dispatch: async () => okSummary, fetcher });
  const local = fakeRes();
  await localHandler(fakeReq({ headers: { authorization: "Bearer cron-secret" } }), local);
  assert.equal(requests.length, 0);
});

test("cron route answers 500 when the dispatch fails", async () => {
  const handler = createCronNotificationsHandler(productionEnv, { dispatch: async () => { throw new Error("notifications_unavailable"); } });
  const res = fakeRes();
  await handler(fakeReq({ headers: { authorization: "Bearer cron-secret" } }), res);
  assert.equal(res.statusCode, 500);
  assert.match(res.body, /notifications_unavailable/);
});

test("cron route stays manually callable in local development without a secret", async () => {
  let called = false;
  const handler = createCronNotificationsHandler({ VITE_APP_ENV: "preprod" }, { dispatch: async () => { called = true; return okSummary; } });
  const res = fakeRes();
  await handler(fakeReq(), res);
  assert.equal(res.statusCode, 200);
  assert.equal(called, true);
});
