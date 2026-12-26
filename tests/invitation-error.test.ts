import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeInvitationError } from "../src/invitation-error.ts";

test("invitation PostgREST failures become Error without losing metadata", () => {
  const failure = {
    code: "P0001",
    details: null,
    hint: null,
    message: "email_unconfirmed",
  };
  const normalized = normalizeInvitationError(failure);

  assert.ok(normalized instanceof Error);
  assert.equal(normalized.message, "email_unconfirmed");
  assert.equal(normalized.code, "P0001");
  assert.equal(normalized.details, null);
  assert.equal(normalized.hint, null);
  assert.deepEqual(failure, {
    code: "P0001",
    details: null,
    hint: null,
    message: "email_unconfirmed",
  });
});

test("invitation normalization keeps the fallback and existing Error fields", () => {
  assert.equal(normalizeInvitationError({}).message, "invitation_failed");

  const original = Object.assign(new Error("rate_limited"), {
    code: "P0001",
    details: "detail",
    hint: "hint",
  });
  const normalized = normalizeInvitationError(original);

  assert.notEqual(normalized, original);
  assert.ok(normalized instanceof Error);
  assert.equal(normalized.message, "rate_limited");
  assert.equal(normalized.code, "P0001");
  assert.equal(normalized.details, "detail");
  assert.equal(normalized.hint, "hint");
});
