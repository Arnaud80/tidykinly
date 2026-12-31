#!/usr/bin/env node
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { seedPreproduction } from "./preprod-seed.ts";
import { fixtureAccounts, fixturePassword } from "./lib/preprod-fixtures.ts";
import { requireLocalSupabase } from "./local-target.mjs";
process.loadEnvFile(".env.local");
const url = requireLocalSupabase(process.env.VITE_SUPABASE_URL);
assert.equal(process.env.TRANSLATION_ENABLED, "false");
assert.equal(process.env.GOOGLE_TRANSLATE_API_KEY, "");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, options);
const clients = [
  createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, options),
  createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, options),
];
const ids = [];
const checked = async (result) => {
  assert.ifError(result.error);
  return result.data;
};
let cleanupError = null;
try {
  for (let index = 0; index < clients.length; index++) {
    const email = `qa.${randomBytes(8).toString("hex")}@tidykinly.invalid`,
      password = `Local.${randomBytes(20).toString("base64url")}!9a`;
    const signup = await checked(
      await clients[index].auth.signUp({ email, password }),
    );
    assert.equal(signup.session, null, "Email confirmation must be required.");
    ids.push(signup.user.id);
    await checked(
      await admin.auth.admin.updateUserById(signup.user.id, {
        email_confirm: true,
      }),
    );
    await checked(
      await clients[index].auth.signInWithPassword({ email, password }),
    );
    await checked(
      await clients[index].rpc("household_action", {
        action: "create",
        payload: { name: `QA ${index}`, memberName: `Owner ${index}` },
      }),
    );
  }
  const snapshot = await checked(await clients[0].rpc("household_snapshot"));
  let state = await checked(
    await clients[0].rpc("household_action", {
      action: "member",
      payload: { name: "Child", role: "child" },
    }),
  );
  const task = state.tasks[0];
  state = await checked(
    await clients[0].rpc("household_action", {
      action: "declare",
      payload: {
        requestId: crypto.randomUUID(),
        taskId: task.id,
        performerId: state.members[1].id,
        roomIds: [task.roomIds[0]],
        performedAt: new Date(Date.now() - 60000).toISOString(),
        minutes: 20,
      },
    }),
  );
  const config = task.configs[task.roomIds[0]];
  const multiplier = [0, 0.8, 1, 1.5][config.difficulty];
  assert.equal(state.completions[0].points, Math.round(config.minutes * multiplier));
  assert.equal(state.completions[0].status, "validated");
  const other = await checked(await clients[1].rpc("household_snapshot"));
  assert.notEqual(other.householdId, snapshot.householdId);
  assert.equal(other.completions.length, 0);
  const attack = await clients[1].rpc("household_action", {
    action: "status",
    payload: { id: state.completions[0].id, status: "cancelled" },
  });
  assert.ok(attack.error, "A foreign completion must not be writable.");
  const anonymous = createClient(
    url,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    options,
  );
  assert.ok((await anonymous.rpc("household_snapshot")).error);
  assert.ok((await clients[0].rpc("claim_task_translation")).error);
  const fixtures = [];
  for (const account of fixtureAccounts) {
    const client = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY, options);
    await checked(await client.auth.signInWithPassword({ email: account.email, password: fixturePassword }));
    fixtures.push({ client, state: await checked(await client.rpc("household_snapshot")) });
  }
  assert.equal(fixtures[0].state.householdId, fixtures[1].state.householdId);
  assert.notEqual(fixtures[0].state.householdId, fixtures[2].state.householdId);
  const beforeSeed = JSON.stringify(fixtures.map(f => f.state));
  await seedPreproduction();
  const afterSeed = [];
  for (const fixture of fixtures) afterSeed.push(await checked(await fixture.client.rpc("household_snapshot")));
  assert.equal(JSON.stringify(afterSeed), beforeSeed, "Reseeding must preserve fixture edits and history.");
  for (const fixture of fixtures) await fixture.client.auth.signOut();
  console.log("PASS: seeded accounts, household isolation and non-destructive idempotent seeding.");
  console.log(
    "PASS: real local signup, mandatory confirmation, sign-in, household creation, child points, household isolation and worker permissions.",
  );
} finally {
  for (const client of clients) await client.auth.signOut();
  // Remove only disposable test households and accounts on this exact local stack.
  if (ids.length) {
    assert.ok(ids.every((id) => /^[a-f0-9-]{36}$/.test(id)));
    const quoted = ids.map((id) => `'${id}'`).join(",");
    const result = spawnSync(
      "docker",
      [
        "exec",
        "-i",
        "supabase_db_tidykinly-local",
        "psql",
        "-U",
        "postgres",
        "-d",
        "postgres",
        "-v",
        "ON_ERROR_STOP=1",
      ],
      {
        encoding: "utf8",
        input: `delete from private.households where id in (select household_id from private.memberships where user_id in (${quoted}));`,
      },
    );
    // No jump statement inside finally: the failure is reported after cleanup.
    if (result.status !== 0)
      cleanupError = new Error("Could not clean up disposable local test households.");
    for (const id of ids) await checked(await admin.auth.admin.deleteUser(id));
  }
}
if (cleanupError) throw cleanupError;
