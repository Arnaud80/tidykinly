import { test } from "node:test";
import assert from "node:assert/strict";
import type { Completion, Member, State } from "../src/domain.ts";
import {
  buildDailyPayload,
  buildGenerationItems,
  buildRecapPayload,
  periodDetails,
  previousPeriodKey,
  type NotificationCandidate,
} from "../src/notification-domain.ts";

const preferences = {
  dailyApp: true,
  dailyEmail: true,
  rankingApp: true,
  weeklyEmail: true,
  monthlyEmail: true,
  yearlyEmail: true,
};

const members: Member[] = [
  { id: "manager", name: "Camille", role: "owner", canValidate: true, canManage: true, accountLinked: true, avatar: "C" },
  { id: "adult", name: "Alex", role: "adult", canValidate: true, accountLinked: true, avatar: "A" },
  { id: "child", name: "Léo", role: "child", canValidate: false, accountLinked: false, avatar: "L" },
];

let completionSequence = 0;
function completion(override: Partial<Completion> = {}): Completion {
  completionSequence += 1;
  return {
    id: `completion-${completionSequence}`,
    requestId: `request-${completionSequence}`,
    taskId: "dishes",
    performerId: "manager",
    authorId: "manager",
    roomIds: ["kitchen"],
    performedAt: "2026-12-14T10:00:00.000Z",
    createdAt: "2026-12-14T10:05:00.000Z",
    minutes: 20,
    points: 10,
    status: "validated",
    ...override,
  };
}

function fixtureState(completions: Completion[] = []): State {
  return {
    householdId: "household-1",
    name: "Maison Test",
    timezone: "Europe/Paris",
    currentMemberId: "manager",
    members: members.map((member) => ({ ...member })),
    rooms: [{ id: "kitchen", name: { fr: "Cuisine", en: "Kitchen" }, icon: "🍳" }],
    tasks: [
      {
        id: "dishes",
        icon: "🍽️",
        name: { fr: "Vaisselle", en: "Dishes" },
        roomIds: ["kitchen"],
        difficulty: 1,
        minutes: 20,
        frequencyDays: 7,
        frequencyMode: "weekly",
        frequencyCount: 1,
        factor: 1,
      },
      {
        id: "floor",
        icon: "🧹",
        name: { fr: "Sol", en: "Floor" },
        roomIds: ["kitchen"],
        difficulty: 2,
        minutes: 15,
        frequencyDays: null,
        frequencyMode: "one-off",
        factor: 1,
      },
    ],
    completions,
    initial: { "dishes:kitchen": "2026-12-01T10:00:00.000Z" },
  };
}

function candidate(override: Partial<NotificationCandidate> = {}): NotificationCandidate {
  return {
    kind: "weekly",
    periodKey: "2026-12-14",
    membershipId: "manager",
    userId: "user-manager",
    householdId: "household-1",
    householdName: "Maison Test",
    timezone: "Europe/Paris",
    email: "camille@example.test",
    emailConfirmed: true,
    language: "fr",
    role: "owner",
    canManage: true,
    preferences: { ...preferences },
    state: fixtureState(),
    ...override,
  };
}

test("previous period boundaries use household calendar days across Paris DST", () => {
  assert.equal(previousPeriodKey("weekly", "2026-03-30"), "2026-03-23");
  assert.deepEqual(periodDetails("weekly", "2026-03-23"), { kind: "weekly", key: "2026-03-23", start: "2026-03-23", end: "2026-03-29" });
  assert.equal(previousPeriodKey("monthly", "2026-03"), "2026-02");
  assert.deepEqual(periodDetails("monthly", "2024-02"), { kind: "monthly", key: "2024-02", start: "2024-02-01", end: "2024-02-29" });
  assert.equal(previousPeriodKey("yearly", "2026"), "2025");
  assert.deepEqual(periodDetails("yearly", "2026"), { kind: "yearly", key: "2026", start: "2026-01-01", end: "2026-12-31" });

  const weekly = buildRecapPayload(candidate({
    periodKey: "2026-03-23",
    state: fixtureState([
      completion({ performedAt: "2026-03-22T23:30:00.000Z", createdAt: "2026-03-22T23:35:00.000Z" }),
      completion({ performedAt: "2026-03-22T22:30:00.000Z", createdAt: "2026-03-22T22:35:00.000Z" }),
    ]),
  }), "2026-03-30T09:00:00.000Z");
  assert.equal(weekly.totals.tasks, 1, "Monday 00:30 in Paris belongs to the new week");
  assert.equal(weekly.previous.tasks, 1, "Sunday 23:30 in Paris belongs to the previous week");

  const monthly = buildRecapPayload(candidate({
    kind: "monthly",
    periodKey: "2026-03",
    state: fixtureState([
      completion({ performedAt: "2026-02-28T23:30:00.000Z", createdAt: "2026-02-28T23:35:00.000Z" }),
      completion({ performedAt: "2026-02-28T22:30:00.000Z", createdAt: "2026-02-28T22:35:00.000Z" }),
    ]),
  }), "2026-04-01T09:00:00.000Z");
  assert.equal(monthly.totals.tasks, 1);
  assert.equal(monthly.previous.tasks, 1);

  const yearly = buildRecapPayload(candidate({
    kind: "yearly",
    periodKey: "2026",
    state: fixtureState([
      completion({ performedAt: "2025-12-31T23:30:00.000Z", createdAt: "2025-12-31T23:35:00.000Z" }),
      completion({ performedAt: "2025-12-31T22:30:00.000Z", createdAt: "2025-12-31T22:35:00.000Z" }),
    ]),
  }), "2027-01-01T09:00:00.000Z");
  assert.equal(yearly.totals.tasks, 1);
  assert.equal(yearly.previous.tasks, 1);
});

test("provisional records mature at exactly 72 hours without mutating the source", () => {
  const source = candidate({
    state: fixtureState([
      completion({
        performedAt: "2026-12-18T08:00:00.000Z",
        createdAt: "2026-12-18T09:00:00.000Z",
        status: "provisional",
        points: 12,
      }),
    ]),
  });
  const before = buildRecapPayload(source, "2026-12-21T08:59:59.999Z");
  const exact = buildRecapPayload(source, "2026-12-21T09:00:00.000Z");
  assert.equal(before.totals.provisionalTasks, 1);
  assert.equal(before.totals.provisionalPoints, 12);
  assert.equal(exact.totals.validatedTasks, 1);
  assert.equal(exact.totals.provisionalTasks, 0);
  assert.equal(exact.recipient.provisionalPoints, 0);
  assert.equal(source.state.completions[0].status, "provisional");
});

test("backdated records count in their performed period and future records are excluded", () => {
  const payload = buildRecapPayload(candidate({
    state: fixtureState([
      completion({ performedAt: "2026-12-13T10:00:00.000Z", createdAt: "2026-12-20T10:00:00.000Z", points: 4 }),
      completion({ performedAt: "2026-12-20T10:00:00.000Z", createdAt: "2026-12-21T10:00:00.000Z", points: 100 }),
      completion({ performedAt: "2026-12-22T10:00:00.000Z", createdAt: "2026-12-20T10:00:00.000Z", points: 100 }),
      completion({ performedAt: "not-a-date", createdAt: "2026-12-20T10:00:00.000Z", points: 100 }),
    ]),
  }), "2026-12-21T09:00:00.000Z");
  assert.equal(payload.totals.tasks, 0);
  assert.equal(payload.previous.tasks, 1);
  assert.equal(payload.previous.points, 4);
});

test("zero activity has no ordinal rank and keeps empty totals", () => {
  const payload = buildRecapPayload(candidate(), "2026-12-21T09:00:00.000Z");
  assert.equal(payload.recipient.rank, null);
  assert.equal(payload.totals.tasks, 0);
  assert.equal(payload.totals.points, 0);
  assert.equal(payload.previous.tasks, 0);
  assert.ok(payload.ranking.every((entry) => entry.points === 0 && entry.tasks === 0));
});

test("recap totals, ranking, trophies and manager-only child details are consistent", () => {
  const state = fixtureState([
    completion({ taskId: "dishes", performerId: "manager", performedAt: "2026-12-14T10:00:00.000Z", createdAt: "2026-12-14T10:05:00.000Z", minutes: 20, points: 10 }),
    completion({ taskId: "floor", performerId: "manager", performedAt: "2026-12-15T10:00:00.000Z", createdAt: "2026-12-21T08:00:00.000Z", minutes: 10, points: 5, status: "provisional" }),
    completion({ taskId: "dishes", performerId: "adult", authorId: "adult", performedAt: "2026-12-16T10:00:00.000Z", createdAt: "2026-12-16T10:05:00.000Z", minutes: 15, points: 7 }),
    completion({ taskId: "floor", performerId: "child", authorId: "manager", performedAt: "2026-12-17T10:00:00.000Z", createdAt: "2026-12-17T10:05:00.000Z", minutes: 30, points: 3 }),
    completion({ performerId: "adult", performedAt: "2026-12-18T10:00:00.000Z", minutes: 99, points: 99, status: "rejected" }),
    completion({ performerId: "child", performedAt: "2026-12-18T11:00:00.000Z", minutes: 88, points: 88, status: "cancelled" }),
    completion({ taskId: "floor", performerId: "manager", performedAt: "2026-12-07T10:00:00.000Z", createdAt: "2026-12-07T10:05:00.000Z", minutes: 8, points: 4 }),
  ]);
  const managerPayload = buildRecapPayload(candidate({ state }), "2026-12-21T09:00:00.000Z");
  assert.deepEqual(
    {
      tasks: managerPayload.totals.tasks,
      validatedTasks: managerPayload.totals.validatedTasks,
      provisionalTasks: managerPayload.totals.provisionalTasks,
      minutes: managerPayload.totals.minutes,
      points: managerPayload.totals.points,
      provisionalPoints: managerPayload.totals.provisionalPoints,
      activeMembers: managerPayload.totals.activeMembers,
      activeDays: managerPayload.totals.activeDays,
    },
    { tasks: 4, validatedTasks: 3, provisionalTasks: 1, minutes: 75, points: 25, provisionalPoints: 5, activeMembers: 3, activeDays: 4 },
  );
  assert.equal(managerPayload.previous.points, 4);
  assert.equal(managerPayload.previous.minutes, 8);
  assert.deepEqual(managerPayload.ranking.map((entry) => [entry.membershipId, entry.points]), [["manager", 15], ["adult", 7], ["child", 3]]);
  assert.equal(managerPayload.recipient.rank, 1);
  assert.equal(managerPayload.recipient.minutes, 30);
  assert.equal(managerPayload.recipient.trophies, 2);
  assert.equal(managerPayload.recipient.provisionalPoints, 5);
  assert.equal(managerPayload.unlinkedMembers.length, 1);
  assert.equal(managerPayload.unlinkedMembers[0].membershipId, "child");
  assert.equal(managerPayload.unlinkedMembers[0].minutes, 30);
  assert.equal(managerPayload.unlinkedMembers[0].trophies, 1);
  assert.ok(managerPayload.upcoming.length > 0 && managerPayload.upcoming.length <= 3);
  assert.ok(!("minutes" in managerPayload.ranking[0]));

  const memberPayload = buildRecapPayload(candidate({
    membershipId: "adult",
    userId: "user-adult",
    role: "adult",
    canManage: false,
    state: { ...state, currentMemberId: "adult" },
  }), "2026-12-21T09:00:00.000Z");
  assert.equal(memberPayload.recipient.rank, 2);
  assert.deepEqual(memberPayload.unlinkedMembers, []);
  assert.deepEqual(Object.keys(memberPayload.ranking[2]).sort(), ["accountLinked", "membershipId", "name", "points", "provisionalPoints", "tasks"]);
});

test("generation follows independent channels and emits one combined weekly email", () => {
  const daily = candidate({ kind: "daily", periodKey: "2026-12-21" });
  const dailyItems = buildGenerationItems(daily, "2026-12-21T18:00:00.000Z");
  assert.equal(dailyItems.notifications.length, 1);
  assert.equal(dailyItems.notifications[0].kind, "daily");
  assert.equal(dailyItems.deliveries.length, 1);
  assert.equal(dailyItems.deliveries[0].kind, "daily");
  assert.deepEqual(dailyItems.push.map((item) => item.kind), ["daily"]);
  assert.deepEqual(buildDailyPayload(daily, "2026-12-21T18:00:00.000Z").period, { kind: "daily", key: "2026-12-21", start: "2026-12-21", end: "2026-12-21" });

  const weeklyItems = buildGenerationItems(candidate(), "2026-12-21T09:00:00.000Z");
  assert.deepEqual(weeklyItems.notifications.map((item) => item.kind), ["ranking"]);
  assert.deepEqual(weeklyItems.deliveries.map((item) => item.kind), ["weekly"]);
  assert.deepEqual(weeklyItems.push.map((item) => item.kind), ["ranking"]);

  const monthlyItems = buildGenerationItems(candidate({ kind: "monthly", periodKey: "2026-11" }), "2026-12-01T09:00:00.000Z");
  assert.deepEqual(monthlyItems.deliveries.map((item) => item.kind), ["monthly"]);
  assert.equal(monthlyItems.notifications.length, 0);
  assert.equal(monthlyItems.push.length, 0);
  const yearlyItems = buildGenerationItems(candidate({ kind: "yearly", periodKey: "2026" }), "2027-01-01T09:00:00.000Z");
  assert.deepEqual(yearlyItems.deliveries.map((item) => item.kind), ["yearly"]);
  assert.equal(yearlyItems.push.length, 0);

  const optedOut = candidate({ preferences: { dailyApp: false, dailyEmail: false, rankingApp: false, weeklyEmail: false, monthlyEmail: false, yearlyEmail: false } });
  assert.deepEqual(buildGenerationItems(optedOut, "2026-12-21T09:00:00.000Z"), { notifications: [], deliveries: [], push: [] });
  const unconfirmed = candidate({ emailConfirmed: false });
  assert.equal(buildGenerationItems(unconfirmed, "2026-12-21T09:00:00.000Z").deliveries.length, 0);
  assert.equal(buildGenerationItems(unconfirmed, "2026-12-21T09:00:00.000Z").notifications.length, 1);
});
