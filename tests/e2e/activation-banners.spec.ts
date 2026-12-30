import { test, expect } from "./fixtures.ts";

// Activation banners (install + push) on connected pages. The install banner
// shows in headless Chromium (not standalone, Chromium install path); the push
// banner additionally requires the build-time VAPID public key and a
// non-denied notification permission, stubbed per test.

const installBanner = (page: any) => page.locator('[data-activation-banner="install"]');
const pushBanner = (page: any) => page.locator('[data-activation-banner="push"]');
const notice = (page: any) => page.locator("#feedback .notice");

const stubPermission = async (page: any, mode: "default" | "denyOnRequest") => {
  await page.addInitScript((mode: string) => {
    let permission = "default";
    Object.defineProperty(Notification, "permission", { get: () => permission, configurable: true });
    if (mode === "denyOnRequest") {
      (Notification as any).requestPermission = async () => {
        permission = "denied";
        return "denied";
      };
    }
  }, mode);
  await page.reload();
};

test("install banner offers three choices and permanent dismissal persists with a preferences pointer", async ({ page, connectedHousehold }) => {
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("Installez Tidykinly sur votre écran d’accueil.");
  await expect(banner.locator("[data-activation-snooze='install']")).toHaveText("Plus tard");
  await expect(banner.locator("[data-activation-dismiss='install']")).toHaveText("Ne plus afficher");
  // Either the native-prompt button or the manual instructions note is shown.
  const action = await banner.locator("[data-activation-install]").count();
  const note = await banner.locator(".activation-banner-note").count();
  expect(action + note).toBeGreaterThan(0);

  await banner.locator("[data-activation-dismiss='install']").click();
  await expect(installBanner(page)).toHaveCount(0);
  await expect(notice(page)).toContainText("ne réapparaîtra pas sur cet appareil");
  await expect(notice(page)).toContainText("depuis vos préférences");

  // Permanent per-device flag survives a reload.
  await page.reload();
  await expect(installBanner(page)).toHaveCount(0);
});

test("later snoozes the install banner for the session only", async ({ page, connectedHousehold }) => {
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await banner.locator("[data-activation-snooze='install']").click();
  await expect(installBanner(page)).toHaveCount(0);

  // sessionStorage survives a reload within the session…
  await page.reload();
  await expect(installBanner(page)).toHaveCount(0);

  // …but a new session shows the banner again.
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(installBanner(page)).toBeVisible();
});

test("install action triggers the captured native prompt and snoozes when dismissed", async ({ page, connectedHousehold }) => {
  await page.evaluate(() => {
    (window as any).__prompted = 0;
    const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<void> };
    event.prompt = async () => {
      (window as any).__prompted += 1;
    };
    window.dispatchEvent(event);
  });
  const banner = installBanner(page);
  const action = banner.locator("[data-activation-install]");
  await expect(action).toBeVisible();
  await expect(action).toHaveText("Installer");
  await action.click();
  await expect.poll(() => page.evaluate(() => (window as any).__prompted)).toBe(1);
  // Prompt dismissed without installing: snoozed for the session, not nagging.
  await expect(installBanner(page)).toHaveCount(0);
});

test("push banner shows when configured and permission is default, and hides on denial", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(!process.env.VITE_VAPID_PUBLIC_KEY, "Requires the VAPID public key");
  test.skip(testInfo.project.name === "mobile", "iPhone user agent requires the home-screen install first");
  await stubPermission(page, "default");
  const banner = pushBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("Activez les notifications sur cet appareil.");
  await expect(banner.locator("[data-activation-push]")).toHaveText("Activer");
  await expect(banner.locator("[data-activation-snooze='push']")).toHaveText("Plus tard");
  await expect(banner.locator("[data-activation-dismiss='push']")).toHaveText("Ne plus afficher");
});

test("push banner permanent dismissal persists and confirms the preferences fallback", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(!process.env.VITE_VAPID_PUBLIC_KEY, "Requires the VAPID public key");
  test.skip(testInfo.project.name === "mobile", "iPhone user agent requires the home-screen install first");
  await stubPermission(page, "default");
  const banner = pushBanner(page);
  await expect(banner).toBeVisible();
  await banner.locator("[data-activation-dismiss='push']").click();
  await expect(pushBanner(page)).toHaveCount(0);
  await expect(notice(page)).toContainText("ne réapparaîtra pas sur cet appareil");
  await expect(notice(page)).toContainText("depuis vos préférences");
  await page.reload();
  await expect(pushBanner(page)).toHaveCount(0);
});

test("push action reports failure and hides the banner when permission is denied", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(!process.env.VITE_VAPID_PUBLIC_KEY, "Requires the VAPID public key");
  test.skip(testInfo.project.name === "mobile", "iPhone user agent requires the home-screen install first");
  await stubPermission(page, "denyOnRequest");
  const banner = pushBanner(page);
  await expect(banner).toBeVisible();
  await banner.locator("[data-activation-push]").click();
  await expect(notice(page)).toContainText("Impossible d’activer les notifications");
  // Permission is now denied: the banner no longer proposes activation.
  await expect(pushBanner(page)).toHaveCount(0);
});

test("iPhone user agent: install banner shows iOS instructions and the push banner stays hidden", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile project only");
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner.locator(".activation-banner-note")).toContainText("Partager");
  await expect(pushBanner(page)).toHaveCount(0);
});

test("preferences keep both actions reachable after dismissal", async ({ page, connectedHousehold }) => {
  // Dismiss both banners first (install always; push when configured).
  const install = installBanner(page);
  if (await install.count()) await install.locator("[data-activation-dismiss='install']").click();
  await page.locator("#notification-bell").click();
  await page.locator("[data-notification-preferences]").click();
  const section = page.locator(".activation-prefs");
  await expect(section).toBeVisible();
  await expect(section).toContainText("Installer l’application");
  await expect(section).toContainText("Non installée sur cet appareil");
  if (process.env.VITE_VAPID_PUBLIC_KEY) {
    await expect(page.locator(".notification-push")).toBeVisible();
  }
});

test("banner layout: single slim row on desktop, 44px touch targets on mobile", async ({ page, connectedHousehold }, testInfo) => {
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  if (testInfo.project.name === "mobile") {
    const button = await banner.locator(".activation-ghost").first().boundingBox();
    expect(button!.height).toBeGreaterThanOrEqual(44);
  } else {
    // Slim single-row bar on wide containers.
    expect(box!.height).toBeLessThan(70);
    const button = await banner.locator(".activation-ghost").first().boundingBox();
    expect(button!.height).toBeGreaterThanOrEqual(24); // WCAG 2.2 AA minimum
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test("banner copy follows the language switch", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Desktop copy check");
  const banner = installBanner(page);
  await expect(banner).toContainText("Installez Tidykinly");
  await page.locator("#language").click();
  await expect(installBanner(page)).toContainText("Install Tidykinly on your home screen.");
  await expect(installBanner(page).locator("[data-activation-snooze='install']")).toHaveText("Later");
  await expect(installBanner(page).locator("[data-activation-dismiss='install']")).toHaveText("Don’t show again");
});
