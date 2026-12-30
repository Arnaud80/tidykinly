import { test } from "node:test";
import assert from "node:assert/strict";
import {
  installBannerVisible,
  pushBannerVisible,
  type BannerFlags,
  type InstallBannerContext,
  type PushBannerContext,
} from "../src/activation-visibility.ts";

const noFlags: BannerFlags = { dismissed: false, snoozed: false };
const installContext = (overrides: Partial<InstallBannerContext> = {}): InstallBannerContext => ({
  installed: false,
  confirmed: false,
  installable: true,
  ...overrides,
});
const pushContext = (overrides: Partial<PushBannerContext> = {}): PushBannerContext => ({
  live: true,
  configured: true,
  supported: true,
  permission: "default",
  subscribed: false,
  ...overrides,
});

test("install banner hides on browsers without any install path", () => {
  assert.equal(installBannerVisible(installContext({ installable: false }), noFlags), false);
});

test("install banner shows on any device while neither installed nor confirmed", () => {
  assert.equal(installBannerVisible(installContext(), noFlags), true);
  assert.equal(installBannerVisible(installContext({ installed: true }), noFlags), false);
});

test("install banner hides after a native or explicit manual installation confirmation", () => {
  assert.equal(installBannerVisible(installContext({ confirmed: true }), noFlags), false);
  assert.equal(installBannerVisible(installContext({ confirmed: true }), { dismissed: false, snoozed: true }), false);
});

test("install banner respects permanent dismissal and session snooze independently", () => {
  assert.equal(installBannerVisible(installContext(), { dismissed: true, snoozed: false }), false);
  assert.equal(installBannerVisible(installContext(), { dismissed: false, snoozed: true }), false);
  assert.equal(installBannerVisible(installContext(), { dismissed: true, snoozed: true }), false);
});

test("push banner requires every condition: live, configured, supported, permission, not subscribed", () => {
  assert.equal(pushBannerVisible(pushContext(), noFlags), true);
  assert.equal(pushBannerVisible(pushContext({ live: false }), noFlags), false);
  assert.equal(pushBannerVisible(pushContext({ configured: false }), noFlags), false);
  assert.equal(pushBannerVisible(pushContext({ supported: false }), noFlags), false);
  assert.equal(pushBannerVisible(pushContext({ subscribed: true }), noFlags), false);
});

test("push banner hides on denied or unsupported permission but shows on default or granted", () => {
  assert.equal(pushBannerVisible(pushContext({ permission: "denied" }), noFlags), false);
  assert.equal(pushBannerVisible(pushContext({ permission: "unsupported" }), noFlags), false);
  assert.equal(pushBannerVisible(pushContext({ permission: "default" }), noFlags), true);
  // Granted but not subscribed (e.g. subscription lost): the banner can offer re-subscribing.
  assert.equal(pushBannerVisible(pushContext({ permission: "granted" }), noFlags), true);
});

test("push banner respects permanent dismissal and session snooze independently", () => {
  assert.equal(pushBannerVisible(pushContext(), { dismissed: true, snoozed: false }), false);
  assert.equal(pushBannerVisible(pushContext(), { dismissed: false, snoozed: true }), false);
});

test("install and push flags are independent: dismissing one keeps the other visible", () => {
  const installFlags: BannerFlags = { dismissed: true, snoozed: false };
  const pushFlags: BannerFlags = { dismissed: false, snoozed: false };
  assert.equal(installBannerVisible(installContext(), installFlags), false);
  assert.equal(pushBannerVisible(pushContext(), pushFlags), true);
});

test("iOS without home-screen install: unsupported push hides the push banner, install banner stays", () => {
  // pushSupport() reports supported=false when iOS is not installed, which is
  // the signal the component feeds here; the install banner remains visible.
  assert.equal(pushBannerVisible(pushContext({ supported: false }), noFlags), false);
  assert.equal(installBannerVisible(installContext(), noFlags), true);
});
