import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { translateText } from "../scripts/lib/translation.ts";

test("provider uses explicit languages and NMT text without leaking response errors", async () => {
  const job = {
    id: crypto.randomUUID(),
    text: "Laver les vitres",
    sourceLanguage: "fr",
    targetLanguage: "en",
  };
  const result = await translateText(job, "test-key", async (url, options) => {
    assert.equal(
      url,
      "https://translation.googleapis.com/language/translate/v2",
    );
    assert.deepEqual(JSON.parse(String(options!.body)), {
      q: job.text,
      source: "fr",
      target: "en",
      format: "text",
      model: "nmt",
    });
    assert.equal(
      (options!.headers as Record<string, string>)["X-Goog-Api-Key"],
      "test-key",
    );
    return new Response(
      JSON.stringify({
        data: { translations: [{ translatedText: "Wash the windows" }] },
      }),
      { status: 200 },
    );
  });
  assert.equal(result, "Wash the windows");
  await assert.rejects(
    () =>
      translateText(
        job,
        "test-key",
        async () => new Response("secret provider details", { status: 403 }),
      ),
    /^Error: Translation provider returned HTTP 403$/,
  );
  await assert.rejects(
    () =>
      translateText(
        job,
        "test-key",
        async () => new Response("{}", { status: 200 }),
      ),
    /Invalid translation/,
  );
});

test("translation jobs require worker privileges, reserve quota and reject obsolete results", async () => {
  const db = new PGlite();
  const user = "11111111-1111-4111-8111-111111111111";
  try {
    await db.exec(
      `create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${user}'); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`,
    );
    await db.exec(
      await readFile(
        new URL("../supabase/schema.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      await readFile(
        new URL("../supabase/translations.sql", import.meta.url),
        "utf8",
      ),
    );
    await db.exec(
      `select set_config('request.jwt.claim.sub','${user}',false); set role authenticated;`,
    );
    const rpc = async (action: string, payload: unknown) =>
      (
        await db.query<{ data: any }>(
          "select public.household_action($1,$2::jsonb) data",
          [action, JSON.stringify(payload)],
        )
      ).rows[0].data;
    let s = await rpc("create", { name: "Test", memberName: "Owner" });
    const definition = { ...s.tasks[0], name: "Laver", language: "fr" };
    s = await rpc("task-save", definition);
    assert.deepEqual(s.tasks[0].name, { fr: "Laver" });
    await assert.rejects(
      () => db.query("select public.claim_task_translation()"),
      /permission denied/,
    );
    await assert.rejects(
      () =>
        db.query("select public.finish_task_translation($1,$2)", [
          crypto.randomUUID(),
          "intrusion",
        ]),
      /permission denied/,
    );
    await db.exec("reset role; set role service_role");
    const claim = async () =>
      (
        await db.query<{ data: any }>(
          "select public.claim_task_translation() data",
        )
      ).rows[0].data;
    const finish = async (id: string, text: string | null) =>
      (
        await db.query<{ ok: boolean }>(
          "select public.finish_task_translation($1,$2) ok",
          [id, text],
        )
      ).rows[0].ok;
    const job = await claim();
    assert.equal(job.text, "Laver");
    assert.equal(job.sourceLanguage, "fr");
    assert.equal(job.targetLanguage, "en");
    assert.equal(await claim(), null);
    await db.exec("reset role; set role authenticated");
    s = await rpc("task-save", { ...definition, name: "Laver autrement" });
    await db.exec("reset role; set role service_role");
    assert.equal(await finish(job.id, "Wash"), false);
    const fresh = await claim();
    assert.equal(fresh.text, "Laver autrement");
    assert.equal(await finish(fresh.id, "Wash differently"), true);
    assert.equal(await finish(fresh.id, "Overwrite"), false);
    await db.exec("reset role; set role authenticated");
    s = (
      await db.query<{ data: any }>("select public.household_snapshot() data")
    ).rows[0].data;
    assert.equal(s.tasks[0].name.en, "Wash differently");
    s = await rpc("task-save", { ...definition, name: "Encore" });
    await db.exec(
      "reset role; update private.translation_usage set characters=199999; set role service_role",
    );
    assert.equal(await claim(), null);
    await db.exec(
      "reset role; update private.translation_usage set characters=0; set role service_role",
    );
    const failed = await claim();
    assert.equal(await finish(failed.id, null), false);
    const retried = await claim();
    assert.ok(retried);
    await db.exec("reset role");
    const usage = await db.query<{ characters: number }>(
      "select characters from private.translation_usage",
    );
    assert.equal(usage.rows[0].characters, 12);
  } finally {
    await db.close();
  }
});
