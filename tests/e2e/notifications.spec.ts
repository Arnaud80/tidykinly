import { createClient } from "@supabase/supabase-js";
import { test, expect } from "./fixtures.ts";
import { periodKey as domainPeriodKey, type State } from "../../src/domain.ts";
import { buildGenerationItems, type NotificationCandidate } from "../../src/notification-domain.ts";

async function seedNotifications(connectedHousehold: { ownerEmail: string; password: string }) {
  const url = process.env.VITE_SUPABASE_URL!;
  const owner = createClient(url, process.env.VITE_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await owner.auth.signInWithPassword({ email: connectedHousehold.ownerEmail, password: connectedHousehold.password });
  expect(login.error).toBeNull();
  const { data: snapshot, error: snapshotError } = await owner.rpc("household_snapshot");
  expect(snapshotError).toBeNull();
  const state = snapshot as State;
  const { data: userData } = await owner.auth.getUser();
  const user = userData.user!;
  const member = state.members.find(member => member.id === state.currentMemberId)!;
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const now = new Date().toISOString();
  const base = {
    membershipId: member.id,
    userId: user.id,
    householdId: state.householdId,
    householdName: state.name,
    timezone: state.timezone,
    email: user.email || null,
    emailConfirmed: true,
    language: "fr" as const,
    role: member.role,
    canManage: true,
    preferences: { dailyApp: true, dailyEmail: true, rankingApp: true, weeklyEmail: true, monthlyEmail: true, yearlyEmail: true },
    state,
  };
  const candidates: NotificationCandidate[] = [
    { ...base, kind: "daily", periodKey: domainPeriodKey(now, "day", state.timezone) },
    { ...base, kind: "weekly", periodKey: domainPeriodKey(now, "week", state.timezone) },
  ];
  const items = candidates.map(candidate => buildGenerationItems(candidate, now));
  const { error: saveError } = await admin.rpc("worker_save_generated", {
    p_notifications: items.flatMap(item => item.notifications),
    p_deliveries: items.flatMap(item => item.deliveries),
  });
  expect(saveError).toBeNull();
  const list = await owner.rpc("notifications_list");
  expect(list.error).toBeNull();
  return { owner, admin, householdId: state.householdId, rankingId: list.data.find((item: any) => item.kind === "ranking").id };
}

for (const language of ["fr", "en"] as const) {
  test(`${language}: notification centre, snapshots, preferences and responsive layout`, async ({ page, connectedHousehold }, testInfo) => {
    const { owner } = await seedNotifications(connectedHousehold);
    await page.reload();
    await expect(page.locator("#notification-bell")).toBeVisible();
    if (language === "en") await page.locator("#language").click();
    await expect(page.locator("#notification-bell")).toBeVisible();
    await expect(page.locator(".notification-badge")).toHaveText("2");

    await page.locator("#notification-bell").click();
    await expect(page.locator("#notification-panel")).toBeVisible();
    await expect(page.locator(".notification-item")).toHaveCount(2);
    await expect(page.locator("#notification-panel")).toContainText(language === "fr" ? "Une petite tâche à saisir ?" : "A small task to log?");
    await expect(page.locator("#notification-panel")).toContainText(language === "fr" ? "Votre semaine est à découvrir" : "Your week is ready to discover");
    expect(await page.locator("#notification-panel").innerText()).not.toMatch(/pts points|du Du/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);

    const firstRead = page.locator("[data-notification-read]").first();
    await firstRead.click();
    await expect(page.locator(".notification-item.read")).toHaveCount(1);
    await page.locator("[data-notification-filter=unread]").click();
    await expect(page.locator(".notification-item")).toHaveCount(1);
    await page.locator("[data-notification-filter=all]").click();
    await page.locator("[data-notification-mark-all]").click();
    await expect(page.locator(".notification-item.unread")).toHaveCount(0);
    await expect(page.locator(".notification-badge")).toHaveCount(0);

    const rankingTitle = language === "fr" ? "Votre semaine est à découvrir" : "Your week is ready to discover";
    const ranking = page.locator(".notification-item").filter({ hasText: rankingTitle });
    await ranking.locator("[data-notification-open]").click();
    await expect(page.locator(".notification-snapshot")).toBeVisible();
    await expect(page.locator(".notification-snapshot")).toContainText(language === "fr" ? "Instantané en lecture seule" : "Read-only snapshot");
    await expect(page.locator(".notification-recap")).toBeVisible();
    await page.screenshot({ path: `/tmp/tidykinly-notification-snapshot-${language}-${testInfo.project.name}.png` });
    await page.locator("[data-notification-back]").first().click();
    await expect(page.locator(".notification-snapshot")).toHaveCount(0);

    await page.locator("#notification-bell").click();
    const dailyTitle = language === "fr" ? "Une petite tâche à saisir ?" : "A small task to log?";
    const daily = page.locator(".notification-item").filter({ hasText: dailyTitle });
    await daily.locator("[data-notification-open]").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.locator("[data-close]").first().click();

    await page.locator("#notification-bell").click();
    await page.locator("[data-notification-preferences]").click();
    await expect(page.locator("#notification-preferences")).toBeVisible();
    const dailyEmail = page.locator("#notification-preferences-form [name=dailyEmail]");
    const initialEmail = await dailyEmail.isChecked();
    await dailyEmail.setChecked(!initialEmail);
    await page.locator("#notification-preferences-form [type=submit]").click();
    await expect(page.locator(".notification-status")).toContainText(language === "fr" ? "Préférences enregistrées" : "Preferences saved");
    const savedPreferences = await owner.rpc("notification_preferences");
    expect(savedPreferences.error).toBeNull();
    expect(savedPreferences.data.dailyEmail).toBe(!initialEmail);

    const hour = page.locator("#notification-schedule-form [name=dailyHour]");
    await hour.fill("19");
    await page.locator("#notification-schedule-form [type=submit]").click();
    await expect(page.locator(".notification-status")).toContainText(language === "fr" ? "Horaires enregistrés" : "Schedule saved");
    const savedSchedule = await owner.rpc("notification_preferences");
    expect(savedSchedule.data.schedule.dailyHour).toBe(19);

    // The push block follows the build-time VAPID public key: visible with its
    // enable button when configured, fully hidden otherwise (unconfigured channel).
    const pushBlock = page.locator(".notification-push");
    if (process.env.VITE_VAPID_PUBLIC_KEY) {
      await expect(pushBlock).toBeVisible();
      await expect(pushBlock.locator("h3")).toContainText(language === "fr" ? "Notifications push" : "Push notifications");
      if (testInfo.project.name === "mobile") {
        // iPhone user agent without a home-screen install: push requires the PWA install first.
        await expect(pushBlock).toContainText(language === "fr" ? "écran d’accueil" : "home screen");
      } else {
        // Headless Chromium denies notifications by default: the blocked state
        // must show first. Then stub a granted permission to see the enable button.
        await expect(pushBlock).toContainText(language === "fr" ? "bloquées dans les réglages" : "blocked in this browser");
        await page.addInitScript(() => {
          Object.defineProperty(Notification, "permission", { get: () => "granted", configurable: true });
        });
        await page.reload();
        await page.locator("#notification-bell").click();
        await page.locator("[data-notification-preferences]").click();
        await expect(page.locator(".notification-push [data-push-toggle]")).toContainText(language === "fr" ? "Activer sur cet appareil" : "Enable on this device");
      }
    } else {
      await expect(pushBlock).toHaveCount(0);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await page.screenshot({ path: `/tmp/tidykinly-notification-preferences-${language}-${testInfo.project.name}.png` });

    const smallTargets = await page.locator("#notification-preferences button, #notification-preferences input").evaluateAll(elements => elements.filter(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && rect.height < 44;
    }).length);
    expect(smallTargets).toBe(0);
    await owner.auth.signOut();
  });
}

test("private snapshot deep links survive sign-in and recheck the recipient membership", async ({ page, connectedHousehold }) => {
  const { owner, rankingId } = await seedNotifications(connectedHousehold);
  const route = `/#snapshot=app:${rankingId}`;
  const signInThroughRoute = async (email: string) => {
    await page.goto(route);
    await expect(page.locator("#auth-form")).toBeVisible();
    await page.locator("#auth-form").getByLabel("Adresse e-mail").fill(email);
    await page.locator("#auth-form").getByLabel("Mot de passe", { exact: true }).fill(connectedHousehold.password);
    await page.locator("#auth-form").getByRole("button", { name: "Se connecter", exact: true }).click();
  };

  await page.locator("#logout").click();
  await signInThroughRoute(connectedHousehold.ownerEmail);
  await expect(page.locator(".notification-snapshot")).toBeVisible();
  await expect(page.locator(".notification-recap")).toBeVisible();
  expect(page.url()).toContain(`#snapshot=app:${rankingId}`);

  await page.locator("#logout").click();
  await signInThroughRoute(connectedHousehold.adultEmail);
  await expect(page.locator(".notification-snapshot")).toHaveCount(0);
  await expect(page.getByText("Cet instantané est introuvable ou n’est plus accessible.")).toBeVisible();
  await expect(page.locator(".notification-recap")).toHaveCount(0);
  await owner.auth.signOut();
});
