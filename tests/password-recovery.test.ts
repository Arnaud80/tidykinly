import { test } from "node:test";
import assert from "node:assert/strict";
import { readRecoveryReturn, cleanRecoveryReturn, recoveryRedirect } from "../src/password-recovery.ts";

test("recovery return is explicit and never consumes ordinary account callbacks", () => {
  const ordinary = new URL("https://tidykinly.example/#access_token=ordinary&refresh_token=ordinary&type=signup");
  assert.equal(readRecoveryReturn(ordinary).active, false);
  assert.equal(readRecoveryReturn(ordinary).accessToken, "");
  for (const suffix of ["?flow=recovery&lang=en#access_token=a&refresh_token=b&type=recovery", "#access_token=a&refresh_token=b&type=recovery"]) {
    const url = new URL(`https://tidykinly.example/${suffix}`);
    const result = readRecoveryReturn(url);
    assert.equal(result.active, true);
    assert.equal(result.accessToken, "a");
    assert.equal(result.refreshToken, "b");
    assert.equal(result.failed, false);
  }
});
test("expired recovery removes untrusted error text and credentials from the URL", () => {
  const url = new URL("https://tidykinly.example/?flow=recovery&lang=en&keep=1#error=access_denied&error_code=otp_expired&error_description=untrusted");
  assert.equal(readRecoveryReturn(url).failed, true);
  assert.equal(cleanRecoveryReturn(url), "/?keep=1");
  assert.equal(readRecoveryReturn(new URL("https://tidykinly.example/?flow=recovery")).accessToken, "");
});
test("recovery links return only to this site's root and retain the selected language", () => {
  for (const language of ["fr", "en"] as const) {
    const url = new URL(recoveryRedirect("https://tidykinly.example", language));
    assert.equal(url.origin, "https://tidykinly.example");
    assert.equal(url.pathname, "/");
    assert.equal(url.searchParams.get("flow"), "recovery");
    assert.equal(readRecoveryReturn(url).language, language);
  }
});
