import { test, expect } from "./fixtures.ts";

// Activation banners (install + push) before the app navigation. Native
// prompt paths are dispatched explicitly; manual paths suppress that event so
// Chromium and the iPhone project deterministically exercise the same fallback.

const installBanner = (page: any) => page.locator('[data-activation-banner="install"]');
const pushBanner = (page: any) => page.locator('[data-activation-banner="push"]');
const notice = (page: any) => page.locator("#feedback .notice");
const confirmationKey = "tidykinly.install.confirmation";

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

const suppressNativeInstallPrompt = async (page: any) => {
  await page.addInitScript(() => {
    window.addEventListener("beforeinstallprompt", (event) => event.stopImmediatePropagation(), true);
  });
  await page.reload();
};

const dispatchInstallPrompt = async (page: any, outcome?: "accepted" | "dismissed") => {
  await page.evaluate((outcome) => {
    (window as any).__prompted = 0;
    const event = new Event("beforeinstallprompt", { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
      userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
    };
    event.prompt = async () => {
      (window as any).__prompted += 1;
    };
    if (outcome) event.userChoice = Promise.resolve({ outcome });
    window.dispatchEvent(event);
  }, outcome);
};

const openPreferences = async (page: any) => {
  await page.locator("#notification-bell").click();
  await page.locator("[data-notification-preferences]").click();
  await expect(page.locator(".activation-prefs")).toBeVisible();
};

test("manual install banner offers three choices and permanent dismissal persists with a preferences pointer", async ({ page, connectedHousehold }, testInfo) => {
  await suppressNativeInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner.locator("[data-activation-confirm-install]")).toHaveText("C’est installé");
  await expect(banner.locator(".activation-banner-text")).toContainText(testInfo.project.name === "mobile" ? "Partager" : "menu du navigateur");
  await expect(banner.locator("[data-activation-snooze='install']")).toHaveText("Plus tard");
  await expect(banner.locator("[data-activation-dismiss='install']")).toHaveText("Ne plus afficher");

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

test("native prompt records acceptance and snoozes only a dismissal", async ({ page, connectedHousehold }) => {
  // Accepted through userChoice, without relying on a later appinstalled event.
  await dispatchInstallPrompt(page, "accepted");
  const action = installBanner(page).locator("[data-activation-install]");
  await expect(action).toBeVisible();
  await expect(action).toHaveText("Installer");
  await action.click();
  await expect.poll(() => page.evaluate(() => (window as any).__prompted)).toBe(1);
  expect(await page.evaluate((key) => localStorage.getItem(key), confirmationKey)).toBe("native");
  await expect(notice(page)).toContainText("Installation lancée");
  await expect(installBanner(page)).toHaveCount(0);
  await page.reload();
  await expect(installBanner(page)).toHaveCount(0);

  // Legacy prompt without userChoice keeps the conservative dismissal path.
  await page.evaluate((key) => {
    localStorage.removeItem(key);
    sessionStorage.clear();
  }, confirmationKey);
  await page.reload();
  await dispatchInstallPrompt(page);
  const dismissedAction = installBanner(page).locator("[data-activation-install]");
  await expect(dismissedAction).toBeVisible();
  await dismissedAction.click();
  await expect.poll(() => page.evaluate(() => (window as any).__prompted)).toBe(1);
  expect(await page.evaluate((key) => localStorage.getItem(key), confirmationKey)).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("tidykinly.banner.install.snoozed"))).toBe("1");
  await expect(installBanner(page)).toHaveCount(0);
});

test("native appinstalled confirmation persists and hides the banner after reload", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Native appinstalled is a Chromium path");
  await expect(installBanner(page)).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect(installBanner(page)).toHaveCount(0);
  expect(await page.evaluate((key) => localStorage.getItem(key), confirmationKey)).toBe("native");

  await page.reload();
  await expect(installBanner(page)).toHaveCount(0);
  await openPreferences(page);
  await expect(page.locator(".activation-prefs-status")).toHaveText("Installation confirmée sur cet appareil");
  await expect(page.locator(".activation-prefs [data-activation-install], .activation-prefs [data-activation-confirm-install]")).toHaveCount(0);
  await expect(page.locator("[data-activation-reset-install]")).toHaveText("Proposer à nouveau l’installation");
});

test("manual install confirmation persists and can be offered again from preferences", async ({ page, connectedHousehold }, testInfo) => {
  await suppressNativeInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner.locator(".activation-banner-text")).toContainText(testInfo.project.name === "mobile" ? "Partager" : "menu du navigateur");
  await banner.locator("[data-activation-confirm-install]").click();
  await expect(installBanner(page)).toHaveCount(0);
  await expect(notice(page)).toContainText("Installation confirmée");
  expect(await page.evaluate((key) => localStorage.getItem(key), confirmationKey)).toBe("manual");

  await page.reload();
  await expect(installBanner(page)).toHaveCount(0);
  await openPreferences(page);
  await expect(page.locator(".activation-prefs-status")).toHaveText("Installation confirmée sur cet appareil");
  await expect(page.locator(".activation-prefs [data-activation-install], .activation-prefs [data-activation-confirm-install]")).toHaveCount(0);
  const reset = page.locator("[data-activation-reset-install]");
  await expect(reset).toHaveText("Proposer à nouveau l’installation");
  await page.locator(".activation-prefs").screenshot({ path: `test-results/activation-preferences-confirmed-${testInfo.project.name}.png` });
  await page.evaluate(() => {
    localStorage.setItem("tidykinly.banner.install.dismissed", "1");
    sessionStorage.setItem("tidykinly.banner.install.snoozed", "1");
  });
  await reset.click();
  await expect(installBanner(page)).toBeVisible();
  await expect(page.locator(".activation-prefs-status")).toHaveText("Non installée sur cet appareil");
  await expect(notice(page)).toContainText("pourra de nouveau être affiché");
  expect(await page.evaluate((key) => localStorage.getItem(key), confirmationKey)).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("tidykinly.banner.install.dismissed"))).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem("tidykinly.banner.install.snoozed"))).toBeNull();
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

test("iPhone user agent: manual install instructions and confirmation show while push stays hidden", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile project only");
  await suppressNativeInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner.locator(".activation-banner-text")).toContainText("Partager");
  await expect(banner.locator("[data-activation-confirm-install]")).toHaveText("C’est installé");
  await expect(pushBanner(page)).toHaveCount(0);
});

test("preferences keep both actions reachable after dismissal", async ({ page, connectedHousehold }) => {
  await suppressNativeInstallPrompt(page);
  const install = installBanner(page);
  if (await install.count()) await install.locator("[data-activation-dismiss='install']").click();
  await openPreferences(page);
  const section = page.locator(".activation-prefs");
  await expect(section).toContainText("Installer l’application");
  await expect(section).toContainText("Non installée sur cet appareil");
  await expect(section.locator("[data-activation-confirm-install]")).toHaveText("C’est installé");
  if (process.env.VITE_VAPID_PUBLIC_KEY) {
    await expect(page.locator(".notification-push")).toBeVisible();
  }
});

test("install and push stack before navigation and keep independent actions", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(!process.env.VITE_VAPID_PUBLIC_KEY, "Requires the VAPID public key");
  test.skip(testInfo.project.name === "mobile", "iPhone user agent requires the home-screen install first");
  await stubPermission(page, "default");
  await dispatchInstallPrompt(page);
  await expect(installBanner(page)).toBeVisible();
  await expect(pushBanner(page)).toBeVisible();
  await expect(page.locator(".activation-banners .activation-banner")).toHaveCount(2);
  await page.screenshot({ path: `test-results/activation-stacked-${testInfo.project.name}-fr.png`, fullPage: true });

  const position = await page.evaluate(() => {
    const banners = document.querySelector(".activation-banners")!;
    const shell = document.querySelector(".shell")!;
    const topbar = document.querySelector(".topbar")!;
    const last = banners.lastElementChild!.getBoundingClientRect();
    return {
      beforeShell: banners.nextElementSibling === shell,
      aboveShell: last.bottom <= shell.getBoundingClientRect().top + 1,
      aboveTopbar: last.bottom <= topbar.getBoundingClientRect().top + 1,
    };
  });
  expect(position).toEqual({ beforeShell: true, aboveShell: true, aboveTopbar: true });

  await installBanner(page).locator("[data-activation-snooze='install']").click();
  await expect(installBanner(page)).toHaveCount(0);
  await expect(pushBanner(page)).toBeVisible();

  // Reset the session snooze, then verify the reverse independence.
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await expect(installBanner(page)).toBeVisible();
  await expect(pushBanner(page)).toBeVisible();
  await pushBanner(page).locator("[data-activation-dismiss='push']").click();
  await expect(pushBanner(page)).toHaveCount(0);
  await expect(installBanner(page)).toBeVisible();
});

test("banner layout: compact square band before navigation with a 44px hit area", async ({ page, connectedHousehold }, testInfo) => {
  await suppressNativeInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  const position = await page.evaluate(() => {
    const banners = document.querySelector(".activation-banners")!;
    const shell = document.querySelector(".shell")!;
    return banners.nextElementSibling === shell && banners.getBoundingClientRect().bottom <= shell.getBoundingClientRect().top + 1;
  });
  expect(position).toBe(true);
  expect(await banner.evaluate((node) => getComputedStyle(node).borderRadius)).toBe("0px");
  expect(await banner.locator(".activation-banner-text").evaluate((node) => getComputedStyle(node).fontSize)).toBe("13.6px");

  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  if (testInfo.project.name !== "mobile") {
    // Slim single-row band on wide containers.
    expect(box!.height).toBeLessThan(70);
  }
  const button = banner.locator(".activation-ghost").first();
  await button.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const metrics = await button.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const hit = (y: number) => document.elementFromPoint(box.x + box.width / 2, y)?.closest("button") === node;
    return {
      height: box.height,
      fontSize: getComputedStyle(node).fontSize,
      horizontalInset: getComputedStyle(node, "::after").left,
      actionGap: getComputedStyle(node.parentElement!).columnGap,
      actionRowGap: getComputedStyle(node.parentElement!).rowGap,
      above: hit(box.y - 4),
      below: hit(box.bottom + 4),
    };
  });
  expect(metrics).toEqual({ height: 32, fontSize: "12px", horizontalInset: "-3px", actionGap: "6px", actionRowGap: "12px", above: true, below: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: `test-results/activation-compact-${testInfo.project.name}-fr.png`, fullPage: true });
});

test("manual banner wraps without overflow and keeps wrapped hit areas disjoint", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Narrow desktop viewport covers the long browser copy");
  await page.setViewportSize({ width: 320, height: 800 });
  await suppressNativeInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toBeVisible();
  await expect(banner.locator("[data-activation-confirm-install]")).toBeVisible();
  const metrics = await banner.evaluate((node) => ({
    pageOverflow: document.documentElement.scrollWidth > innerWidth,
    bannerOverflow: node.scrollWidth > node.clientWidth,
    buttonHeights: [...node.querySelectorAll("button")].map((button) => button.getBoundingClientRect().height),
  }));
  expect(metrics.pageOverflow).toBe(false);
  expect(metrics.bannerOverflow).toBe(false);
  expect(metrics.buttonHeights.every((height) => height === 32)).toBe(true);
  await page.locator(".activation-banners").screenshot({ path: "test-results/activation-compact-320-fr.png" });

  // Force a narrow action row to exercise wrapping even when 320px fits all
  // three controls on one line. Each 6px vertical extension then meets the
  // next row's extension at the 12px row gap, without overlap.
  const actions = banner.locator(".activation-banner-actions");
  await actions.evaluate((node) => {
    node.style.width = "160px";
    node.style.maxWidth = "160px";
  });
  await banner.evaluate((node) => node.scrollIntoView({ block: "center" }));
  const wrapped = await banner.evaluate((node) => {
    const buttons = [...node.querySelectorAll("button")];
    const rows = new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().y)));
    const hits = buttons.map((button) => {
      const box = button.getBoundingClientRect();
      const hit = (y: number) => document.elementFromPoint(box.x + box.width / 2, y)?.closest("button") === button;
      return { above: hit(box.y - 4), below: hit(box.bottom + 4) };
    });
    return {
      rows: rows.size,
      rowGap: getComputedStyle(node.querySelector(".activation-banner-actions")!).rowGap,
      hits,
    };
  });
  expect(wrapped.rows).toBeGreaterThan(1);
  expect(wrapped.rowGap).toBe("12px");
  expect(wrapped.hits.every((hit) => hit.above && hit.below)).toBe(true);
  await banner.screenshot({ path: "test-results/activation-wrapped-320-fr.png" });
});

test("banner copy follows the language switch in native and manual modes", async ({ page, connectedHousehold }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Desktop copy check");
  await dispatchInstallPrompt(page);
  const banner = installBanner(page);
  await expect(banner).toContainText("Installez Tidykinly");
  await page.locator("#language").click();
  await expect(installBanner(page)).toContainText("Install Tidykinly on your home screen.");
  await expect(installBanner(page).locator("[data-activation-snooze='install']")).toHaveText("Later");
  await expect(installBanner(page).locator("[data-activation-dismiss='install']")).toHaveText("Don’t show again");
  await page.screenshot({ path: "test-results/activation-compact-desktop-en.png", fullPage: true });

  // Reload without a native prompt: the manual confirmation is localized too.
  await suppressNativeInstallPrompt(page);
  await expect(installBanner(page).locator("[data-activation-confirm-install]")).toHaveText("It’s installed");
  await page.locator("#language").click();
  await expect(installBanner(page).locator("[data-activation-confirm-install]")).toHaveText("C’est installé");
});
