import { test } from "node:test";
import assert from "node:assert/strict";
import { requireLocalSupabase } from "../scripts/local-target.mjs";
test("local preproduction rejects hosted URLs, alternate ports and misleading hostnames", () => {
  for (const value of [
    "https://xcyaojjayzyomqnpreel.supabase.co",
    "http://127.0.0.1:54321",
    "http://127.0.0.1:55321.evil.test",
    "http://localhost:55321@evil.test",
    undefined,
  ])
    assert.throws(() => requireLocalSupabase(value));
  assert.equal(
    requireLocalSupabase("http://127.0.0.1:55321"),
    "http://127.0.0.1:55321",
  );
});
