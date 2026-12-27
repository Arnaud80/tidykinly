import { test } from "node:test";
import assert from "node:assert/strict";
import { runNotificationDispatch } from "../server/notification-dispatch.mjs";

const localEnv = {
  VITE_APP_ENV: "preprod",
  VITE_SUPABASE_URL: "http://127.0.0.1:55321",
  SUPABASE_URL: "http://127.0.0.1:55321",
  SUPABASE_SECRET_KEY: "service-secret",
  LOCAL_APP_ORIGIN: "http://127.0.0.1:5173",
};
const dailyPayload = {
  version: 1,
  householdId: "household-1",
  householdName: "Maison Test",
  timezone: "Europe/Paris",
  period: { kind: "daily", key: "2026-12-27", start: "2026-12-27", end: "2026-12-27" },
  generatedAt: "2026-12-27T18:00:00.000Z",
  recipient: { membershipId: "member-1", name: "Camille" },
};
const delivery = {
  id: "11111111-1111-4111-8111-111111111111",
  membership_id: "22222222-2222-4222-8222-222222222222",
  household_id: "household-1",
  kind: "daily",
  period_key: "2026-12-27",
  recipient_email: "camille@example.test",
  language: "fr",
  payload: dailyPayload,
  idempotency_key: "tidykinly/22222222-2222-4222-8222-222222222222/daily/2026-12-27",
};
const ok = (data: unknown) => ({ data, error: null });

test("local dispatch generates, claims and sends through Mailpit with stable idempotency", async () => {
  const calls: { name: string; args: any }[] = [];
  const requests: { url: string; options: any }[] = [];
  const client = {
    rpc: async (name: string, args: any) => {
      calls.push({ name, args });
      if (name === "worker_due_candidates") return ok([{ membershipId: "candidate-1" }]);
      if (name === "worker_save_generated") return ok({ notifications: 1, deliveries: 1 });
      if (name === "worker_claim_deliveries") return ok([delivery]);
      if (name === "worker_finish_delivery") return ok(true);
      throw new Error(`unexpected rpc ${name}`);
    },
  };
  const summary = await runNotificationDispatch({
    env: localEnv,
    client,
    now: "2026-12-27T18:00:00.000Z",
    fetcher: async (url: string, options: any) => {
      requests.push({ url, options });
      return { ok: true };
    },
    generateItems: async () => ({
      notifications: [{ membershipId: "member-1", kind: "daily", periodKey: "2026-12-27", payload: dailyPayload }],
      deliveries: [{ membershipId: "member-1", kind: "daily", periodKey: "2026-12-27", language: "fr", payload: dailyPayload }],
    }),
  });
  assert.deepEqual(summary, { candidates: 1, notifications: 1, deliveries: 1, claimed: 1, sent: 1, failed: 0, generationErrors: 0, errors: [] });
  assert.equal(calls[0].name, "worker_due_candidates");
  assert.equal(calls[0].args.p_now, "2026-12-27T18:00:00.000Z");
  assert.equal(calls[1].name, "worker_save_generated");
  assert.equal(calls[1].args.p_notifications.length, 1);
  assert.equal(calls[1].args.p_deliveries.length, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, "http://127.0.0.1:55324/api/v1/send");
  assert.equal(requests[0].options.headers.Authorization, undefined);
  assert.equal(requests[0].options.headers["Idempotency-Key"], delivery.idempotency_key);
  const body = JSON.parse(requests[0].options.body);
  assert.deepEqual(body.To, [{ Email: "camille@example.test" }]);
  assert.match(body.HTML, /<html lang="fr"/);
  assert.match(body.Text, /#declare=household-1/);
  const finish = calls.find((call) => call.name === "worker_finish_delivery");
  assert.deepEqual(finish?.args, { p_id: delivery.id, p_success: true, p_error: null });
});

test("weekly delivery links to its immutable email snapshot and records render failures", async () => {
  const weeklyDelivery = { ...delivery, kind: "weekly", period_key: "2026-12-21", payload: { ...dailyPayload, period: { kind: "weekly", key: "2026-12-21", start: "2026-12-21", end: "2026-12-27" } } };
  const calls: { name: string; args: any }[] = [];
  let renderArgs: any;
  const client = {
    rpc: async (name: string, args: any) => {
      calls.push({ name, args });
      if (name === "worker_due_candidates") return ok([]);
      if (name === "worker_claim_deliveries") return ok([weeklyDelivery]);
      if (name === "worker_finish_delivery") return ok(true);
      throw new Error(`unexpected rpc ${name}`);
    },
  };
  const summary = await runNotificationDispatch({
    env: localEnv,
    client,
    fetcher: async () => ({ ok: true }),
    renderEmail: async (args: any) => {
      renderArgs = args;
      return { subject: "subject", text: "text", html: "html" };
    },
  });
  assert.equal(summary.sent, 1);
  assert.equal(renderArgs.actionUrl, `http://127.0.0.1:5173/#snapshot=email:${weeklyDelivery.id}`);
  assert.equal(renderArgs.preferencesUrl, "http://127.0.0.1:5173/#preferences");

  const failureCalls: { name: string; args: any }[] = [];
  const failed = await runNotificationDispatch({
    env: localEnv,
    client: {
      rpc: async (name: string, args: any) => {
        failureCalls.push({ name, args });
        if (name === "worker_due_candidates") return ok([]);
        if (name === "worker_claim_deliveries") return ok([delivery]);
        if (name === "worker_finish_delivery") return ok(true);
        throw new Error(`unexpected rpc ${name}`);
      },
    },
    fetcher: async () => { throw new Error("must not send"); },
    renderEmail: async () => { throw new Error("bad payload"); },
  });
  assert.equal(failed.failed, 1);
  assert.equal(failed.sent, 0);
  const finish = failureCalls.find((call) => call.name === "worker_finish_delivery");
  assert.equal(finish?.args.p_success, false);
  assert.match(finish?.args.p_error, /bad payload/);
});

test("external dispatch is refused unless separately and explicitly configured", async () => {
  let called = false;
  await assert.rejects(() => runNotificationDispatch({
    env: { ...localEnv, VITE_APP_ENV: "production", SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_URL: "https://example.supabase.co" },
    client: { rpc: async () => { called = true; return ok([]); } },
    fetcher: async () => { called = true; return { ok: true }; },
  }), /external_notifications_not_authorized/);
  assert.equal(called, false);
});

test("generation batches are bounded", async () => {
  let dueCalls = 0;
  const summary = await runNotificationDispatch({
    env: localEnv,
    maxGenerationBatches: 2,
    client: {
      rpc: async (name: string) => {
        if (name === "worker_due_candidates") {
          dueCalls += 1;
          return ok(Array.from({ length: 200 }, (_, index) => ({ index })));
        }
        if (name === "worker_claim_deliveries") return ok([]);
        throw new Error(`unexpected rpc ${name}`);
      },
    },
    generateItems: async () => ({ notifications: [], deliveries: [] }),
    fetcher: async () => { throw new Error("must not send"); },
  });
  assert.equal(dueCalls, 2);
  assert.equal(summary.candidates, 400);
});
