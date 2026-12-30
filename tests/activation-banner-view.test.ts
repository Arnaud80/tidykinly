import { test } from "node:test";
import assert from "node:assert/strict";
import { activationBannerMarkup } from "../src/ui/activation-banner-view.ts";

test("native install renderer keeps the shared structure and French actions", () => {
  const html = activationBannerMarkup({
    lang: "fr",
    kind: "install",
    labelKey: "bannerInstallLabel",
    textKey: "bannerInstallText",
    action: "install",
    actionLabelKey: "bannerInstallAction",
  });
  assert.match(html, /class="activation-banner-inner"/);
  assert.match(html, /data-activation-banner="install"/);
  assert.match(html, /data-activation-install/);
  assert.match(html, /data-activation-snooze="install"/);
  assert.match(html, /data-activation-dismiss="install"/);
  assert.match(html, />Installer</);
  assert.match(html, />Plus tard</);
  assert.match(html, />Ne plus afficher</);
  assert.doesNotMatch(html, /data-example/);
});

test("manual renderer exposes the English explicit confirmation and reference example hook", () => {
  const html = activationBannerMarkup({
    lang: "en",
    kind: "install",
    labelKey: "bannerInstallLabel",
    textKey: "bannerInstallBrowser",
    action: "confirm-install",
    actionLabelKey: "bannerInstallConfirmedAction",
    example: true,
  });
  assert.match(html, /data-activation-confirm-install data-example/);
  assert.match(html, />It’s installed</);
  assert.match(html, /From the browser menu/);
  assert.match(html, />Later</);
  assert.match(html, />Don’t show again</);
});

test("push renderer keeps notification actions independent from install", () => {
  const html = activationBannerMarkup({
    lang: "fr",
    kind: "push",
    labelKey: "bannerPushLabel",
    textKey: "bannerPushText",
    action: "push",
    actionLabelKey: "bannerPushAction",
  });
  assert.match(html, /data-activation-banner="push"/);
  assert.match(html, /data-activation-push/);
  assert.match(html, /data-activation-snooze="push"/);
  assert.match(html, /data-activation-dismiss="push"/);
  assert.doesNotMatch(html, /data-activation-snooze="install"/);
});
