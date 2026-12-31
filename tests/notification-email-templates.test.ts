import { test } from "node:test";
import assert from "node:assert/strict";
import { notificationEmail, recapEmail, recapEmailKinds } from "../server/email-templates.mjs";

const origin = "https://tidykinly.example";
const dailyPayload = {
  version: 1,
  householdId: "11111111-1111-4111-8111-111111111111",
  householdName: "Les <Tilleuls>",
  timezone: "Europe/Paris",
  period: { kind: "daily", key: "2026-12-27", start: "2026-12-27", end: "2026-12-27" },
  generatedAt: "2026-12-27T18:00:00.000Z",
  recipient: { membershipId: "member-1", name: "Camille <script>" },
};
const recapPayload = {
  version: 1,
  householdId: "11111111-1111-4111-8111-111111111111",
  householdName: "Les <Tilleuls>",
  timezone: "Europe/Paris",
  period: { kind: "weekly", key: "2026-12-21", start: "2026-12-21", end: "2026-12-27" },
  generatedAt: "2026-12-28T09:00:00.000Z",
  totals: { tasks: 4, validatedTasks: 3, provisionalTasks: 1, minutes: 75, points: 25, provisionalPoints: 5, activeMembers: 3, activeDays: 4, cleanliness: 86.5 },
  previous: { tasks: 2, validatedTasks: 2, provisionalTasks: 0, minutes: 30, points: 10, provisionalPoints: 0, activeMembers: 1, activeDays: 2, cleanliness: null },
  recipient: { membershipId: "member-1", name: "Camille <script>", role: "owner", accountLinked: true, rank: 1, points: 15, provisionalPoints: 5, tasks: 2, validatedTasks: 1, provisionalTasks: 1, minutes: 30, trophies: 2 },
  ranking: [
    { membershipId: "member-1", name: "Camille <script>", accountLinked: true, points: 15, provisionalPoints: 5, tasks: 2 },
    { membershipId: "member-2", name: "Alex & Sam", accountLinked: false, points: 10, provisionalPoints: 0, tasks: 2 },
  ],
  unlinkedMembers: [{ membershipId: "member-2", name: "Alex & Sam", role: "child", accountLinked: false, rank: 2, points: 10, provisionalPoints: 0, tasks: 2, validatedTasks: 2, provisionalTasks: 0, minutes: 45, trophies: 1 }],
  upcoming: [{ taskId: "task-1", icon: "🧹", name: { fr: "Vaisselle <b>", en: "Dishes <b>" }, rooms: [{ id: "room-1", icon: "🍳", name: { fr: "Cuisine & salon", en: "Kitchen & living room" } }], need: 100, dueAt: "2026-12-29T10:00:00.000Z" }],
};

for (const kind of recapEmailKinds) for (const language of ["fr", "en"]) {
  test(`${kind} recap email is branded, localized, accessible HTML and text (${language})`, () => {
    const payload = kind === "daily" ? dailyPayload : { ...recapPayload, period: { ...recapPayload.period, kind } };
    const actionUrl = `${origin}/#snapshot=email:11111111-1111-4111-8111-111111111111`;
    const preferencesUrl = `${origin}/#preferences`;
    const email = recapEmail({ kind, language, origin, payload, actionUrl, preferencesUrl });
    assert.match(email.html, new RegExp(`<html lang="${language}"`));
    assert.match(email.html, /role="presentation"/);
    assert.match(email.html, />tidykinly<\/span>/);
    assert.equal((email.html.match(/<h1 /g) || []).length, 1);
    assert.ok(!/<img |<script|<svg|display:flex|display:grid|box-shadow|tracking/i.test(email.html));
    assert.ok(email.html.includes("#snapshot=email:11111111-1111-4111-8111-111111111111") || kind === "daily");
    assert.ok(email.text.includes(actionUrl));
    assert.ok(email.text.includes(preferencesUrl));
    assert.ok(email.text.includes(`${origin}/#privacy`));
    assert.ok(Buffer.byteLength(email.html) < 102_000);
    assert.ok(!email.html.includes("<script>"));
    assert.ok(!email.html.includes("<b>"));
    assert.ok(email.html.includes("&lt;script&gt;"));
    if (kind !== "daily") {
      assert.ok(email.html.includes(language === "en" ? "provisional" : "provisoire"));
      assert.ok(email.text.includes(language === "en" ? "Household leaderboard" : "Le classement du foyer"));
    }
  });
}

test("every recap subject names the household so multi-household inboxes stay distinguishable", () => {
  for (const kind of recapEmailKinds) for (const language of ["fr", "en"]) {
    const payload = kind === "daily" ? dailyPayload : { ...recapPayload, period: { ...recapPayload.period, kind } };
    const email = recapEmail({ kind, language, origin, payload, actionUrl: `${origin}/#snapshot=email:id`, preferencesUrl: `${origin}/#preferences` });
    assert.ok(email.subject.includes("[Les <Tilleuls>]"), `${kind}/${language}: ${email.subject}`);
    assert.ok(email.html.includes(`<title>[Les &lt;Tilleuls&gt;]`), `${kind}/${language} html title must escape the household name`);
    assert.ok(!email.html.includes("<title>[Les <Tilleuls>]"), "raw household markup must not reach the html title");
  }
});

test("recap point units remain pts in French and English", () => {
  for (const language of ["fr", "en"]) {
    const email = recapEmail({ kind: "weekly", language, origin, payload: recapPayload, actionUrl: `${origin}/#snapshot=email:id`, preferencesUrl: `${origin}/#preferences` });
    assert.ok(email.text.includes("25 pts"), language);
    assert.ok(email.html.includes("25 pts"), language);
    assert.ok(!email.text.includes("25 points"), language);
  }
});

test("the shared template entry point delegates new kinds without changing their output", () => {
  const args = { kind: "daily", language: "fr", origin, payload: dailyPayload, actionUrl: `${origin}/#declare:household`, preferencesUrl: `${origin}/#preferences` };
  assert.deepEqual(notificationEmail(args), recapEmail(args));
});

test("manager-only child details and plain text mirror the same snapshot", () => {
  const manager = recapEmail({ kind: "weekly", language: "fr", origin, payload: recapPayload, actionUrl: `${origin}/#snapshot=email:id`, preferencesUrl: `${origin}/#preferences` });
  assert.ok(manager.html.includes("Enfants sans compte"));
  assert.ok(manager.text.includes("Enfants sans compte"));
  assert.ok(manager.text.includes("45 min"));
  const memberPayload = { ...recapPayload, unlinkedMembers: [] };
  const member = recapEmail({ kind: "weekly", language: "en", origin, payload: memberPayload, actionUrl: `${origin}/#snapshot=email:id`, preferencesUrl: `${origin}/#preferences` });
  assert.ok(!member.html.includes("Children without accounts"));
  assert.ok(!member.text.includes("Children without accounts"));
});

test("recap emails reject unsafe links and malformed payloads", () => {
  for (const actionUrl of ["javascript:alert(1)", "data:text/html,evil", "file:///tmp/a"]) {
    assert.throws(() => recapEmail({ kind: "weekly", origin, payload: recapPayload, actionUrl, preferencesUrl: `${origin}/#preferences` }), /invalid_email_url/);
  }
  assert.throws(() => recapEmail({ kind: "weekly", origin, payload: { ...recapPayload, version: 2 } }), /invalid_recap_payload/);
  assert.throws(() => recapEmail({ kind: "unknown", origin, payload: recapPayload }), /invalid_email_kind/);
});
