import { test } from "node:test";
import assert from "node:assert/strict";
import { consumeOAuthReturn, rememberOAuthFlow } from "../src/oauth.ts";
function storage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); } } as Storage;
}
test("OAuth refusal restores intent, removes untrusted error details and preserves unrelated navigation", () => {
  for (const suffix of ["#error=access_denied&error_description=private&invite=abc", "?error=access_denied&error_description=private&lang=en"]) {
    const store = storage();
    rememberOAuthFlow(store, "signup");
    const url = new URL(`http://127.0.0.1:5173/${suffix}`);
    assert.equal(consumeOAuthReturn(url, store), "signup");
    assert.ok(!url.href.includes("private"));
    assert.ok(!url.href.includes("error"));
    assert.ok(url.href.includes("invite=abc") || url.href.includes("lang=en"));
    assert.equal(store.getItem("tidykinly.oauth-flow"), null);
  }
});
test("successful OAuth leaves session fragments for the Supabase client", () => {
  const url = new URL("http://127.0.0.1:5173/#access_token=example&refresh_token=example");
  const store = storage();
  rememberOAuthFlow(store, "auth");
  const before = url.href;
  assert.equal(consumeOAuthReturn(url, store), null);
  assert.equal(url.href, before);
});
