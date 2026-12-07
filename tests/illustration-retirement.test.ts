import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { retiredHouseImages } from "../server/retired-house-images.mjs";

test("retired HTTP endpoint never reads credentials or calls a provider", () => {
  for (const method of ["GET", "POST"]) {
    const headers: Record<string, string> = {};
    const response = {
      statusCode: 0,
      setHeader: (name: string, value: string) => (headers[name] = value),
      end: (body: string) =>
        assert.deepEqual(JSON.parse(body), { error: "feature_retired" }),
    };
    retiredHouseImages({ method }, response);
    assert.equal(response.statusCode, 410);
    assert.equal(headers["Cache-Control"], "no-store");
  }
});
test("retirement disables legacy RPCs and themes, preserves private records and household isolation", async () => {
  const db = new PGlite();
  const owner = "10000000-0000-4000-8000-000000000000",
    other = "20000000-0000-4000-8000-000000000000";
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
      create table auth.users(id uuid primary key); insert into auth.users values('${owner}'),('${other}');
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    for (const file of [
      "schema.sql",
      "task-rooms.sql",
      "room-type-catalog.sql",
    ])
      await db.exec(
        await readFile(new URL(`../supabase/${file}`, import.meta.url), "utf8"),
      );
    const legacy = await readFile(new URL("../supabase/migrations/20261122105602_custom_house_images.sql", import.meta.url), "utf8");
    await db.exec(legacy.split("-- No client object policies:")[0]);
    const identity = async (id: string) =>
      db.exec(
        `reset role; select set_config('request.jwt.claim.sub','${id}',false); set role authenticated;`,
      );
    const action = async (name: string, payload: unknown = {}) =>
      (
        await db.query<{ data: any }>(
          "select public.household_action($1,$2::jsonb) data",
          [name, JSON.stringify(payload)],
        )
      ).rows[0].data;
    await identity(owner);
    const first = await action("create", {
      name: "First",
      memberName: "Owner",
    });
    await identity(other);
    const second = await action("create", {
      name: "Second",
      memberName: "Other",
    });
    await db.exec(`reset role; update private.households set state=state||'{"theme":"modern","customHouseImageId":"legacy-image"}' where id='${first.householdId}';
      insert into private.house_image_jobs(household_id,request_id,status,object_path) values('${first.householdId}','30000000-0000-4000-8000-000000000000','ready','retained/private.png');`);
    const before = (
      await db.query("select * from private.households order by id")
    ).rows;
    const retirement = await readFile(
      new URL("../supabase/retire-house-illustrations.sql", import.meta.url),
      "utf8",
    );
    await db.exec(retirement);
    await db.exec(retirement);
    assert.deepEqual(
      (await db.query("select * from private.households order by id")).rows,
      before,
    );
    assert.equal(
      (await db.query("select object_path from private.house_image_jobs"))
        .rows[0].object_path,
      "retained/private.png",
    );
    for (const id of [owner, other]) {
      await identity(id);
      await assert.rejects(
        () => action("theme", { theme: "modern" }),
        /feature_retired/,
      );
      await assert.rejects(
        () => db.query("select private.action('theme','{}')"),
        /feature_retired/,
      );
      await assert.rejects(
        () => db.query("select public.house_image_action('apply','{}')"),
        /does not exist/,
      );
      await assert.rejects(
        () => db.query("select * from private.house_image_jobs"),
        /permission denied/,
      );
      const snapshot = (
        await db.query<{ data: any }>("select public.household_snapshot() data")
      ).rows[0].data;
      assert.equal(
        snapshot.householdId,
        id === owner ? first.householdId : second.householdId,
      );
      assert.equal(snapshot.theme, undefined);
      assert.equal(snapshot.customHouseImageId, undefined);
    }
    await db.exec("reset role; set role service_role");
    await assert.rejects(
      () => db.query("select public.house_image_worker('reserve','{}')"),
      /does not exist/,
    );
    await db.exec("reset role");
    const cleanup = await readFile(new URL("../supabase/mascot-cleanup.sql", import.meta.url), "utf8");
    await db.exec(cleanup); await db.exec(cleanup);
    assert.equal((await db.query("select to_regclass('private.house_image_jobs') object")).rows[0].object, null);
    assert.equal((await db.query("select to_regclass('private.house_image_budget') object")).rows[0].object, null);
    const retained = (await db.query<{state:any}>("select state from private.households")).rows;
    assert.equal(retained.length,2);
    for (const {state} of retained) { assert.equal(state.theme,undefined); assert.equal(state.customHouseImageId,undefined); assert.ok(state.tasks.length); }
    await db.exec("reset role; set role anon");
    await assert.rejects(
      () => db.query("select public.household_snapshot()"),
      /permission denied/,
    );
  } finally {
    await db.close();
  }
});
