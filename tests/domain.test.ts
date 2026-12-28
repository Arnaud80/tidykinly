import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState } from "../src/demo.ts";
import {
  DAY,
  saveTask,
  availableTasks,
  autoValidate,
  changeStatus,
  deleteCompletion,
  declare,
  houseScore,
  initializeRoom,
  latest,
  nextDue,
  periodKey,
  points,
  pointsEvolution,
  rollingMonthKeys,
  trophyEntries,
  taskTotals,
  taskImportCopy,
  ranking,
  roomScore,
  roomTaskNeed,
  roomsByNecessity,
  taskDueDate,
  taskNeed,
  taskCleanliness,
  scoreStatus,
  trophies,
  listedTasks,
} from "../src/domain.ts";
import {
  frequencyText,
  frequencyMode,
  frequencyDaysOf,
} from "../src/i18n.ts";
const input = (override = {}) => ({
  requestId: crypto.randomUUID(),
  taskId: "vacuum",
  performerId: "lea",
  roomIds: ["living"],
  performedAt: new Date().toISOString(),
  minutes: 20,
  ...override,
});
test("duration and difficulty bounds", () => {
  assert.equal(points(3, 1440), 2160);
  for (const [d, m] of [
    [0, 20],
    [6, 20],
    [2, 0],
    [2, 1441],
    [2, 1.5],
  ])
    assert.throws(() => points(d, m));
});
test("weighted cleanliness, null rooms and exact thresholds", () => {
  const s = demoState(),
    now = Date.now();
  s.tasks = [
    {
      ...s.tasks[0],
      id: "a",
      roomIds: ["living"],
      frequencyDays: 7,
      factor: 3,
    },
    {
      ...s.tasks[0],
      id: "b",
      roomIds: ["living"],
      frequencyDays: 7,
      factor: 3,
    },
  ];
  s.initial = {
    "a:living": new Date(now - 10.5 * DAY).toISOString(),
    "b:living": new Date(now - 7 * DAY).toISOString(),
  };
  assert.equal(roomScore(s, "living", now), 75);
  assert.equal(roomScore(s, "bathroom", now), 100);
  assert.equal(houseScore(s, now), 95);
  assert.equal(scoreStatus(89.999), "care");
  assert.equal(scoreStatus(90), "clean");
  assert.equal(scoreStatus(40), "dirty");
  assert.equal(scoreStatus(39.999), "late");
});
test("other performer is validated, excluded rooms retain deadline, idempotency", () => {
  let s = demoState();
  const bedroom = latest(s, "vacuum", "bedroom"),
    i = input();
  s = declare(s, i);
  assert.equal(s.completions[0].status, "validated");
  assert.equal(s.completions[0].points, 30);
  assert.equal(latest(s, "vacuum", "bedroom"), bedroom);
  assert.equal(latest(s, "vacuum", "living"), i.performedAt);
  assert.equal(declare(s, i).completions.length, 1);
  assert.equal(trophies(s, "lea").firstTasks.length, 1);
});
test("latest keeps canonical UTC ISO dates in chronological order", () => {
  const state = demoState();
  const base = state.completions[0];
  state.completions = [
    {
      ...base,
      id: "older",
      taskId: "vacuum",
      roomIds: ["living"],
      performedAt: "2026-12-27T23:59:59.999Z",
      status: "validated",
    },
    {
      ...base,
      id: "newer",
      taskId: "vacuum",
      roomIds: ["living"],
      performedAt: "2026-12-28T00:00:00.000Z",
      status: "validated",
    },
  ];
  state.initial = { "vacuum:living": "2026-12-28T00:00:00.001Z" };
  assert.equal(latest(state, "vacuum", "living"), "2026-12-28T00:00:00.001Z");
  state.initial = {};
  assert.equal(latest(state, "vacuum", "living"), "2026-12-28T00:00:00.000Z");
});

test("rejection restores previous date and removes provisional points", () => {
  let s = demoState();
  const old = latest(s, "vacuum", "living");
  s.currentMemberId = "alex";
  s = declare(s, input({ performerId: "alex" }));
  assert.equal(s.completions[0].status, "provisional");
  assert.equal(ranking(s, "year").find((m) => m.id === "alex")!.points, 30);
  assert.throws(() => changeStatus(s, s.completions[0].id, "validated"));
  s.currentMemberId = "camille";
  s = changeStatus(s, s.completions[0].id, "rejected");
  assert.equal(latest(s, "vacuum", "living"), old);
  assert.equal(ranking(s, "year").find((m) => m.id === "alex")!.points, 0);
});
test("cancellation removes trophies; non validator cannot act", () => {
  let s = declare(demoState(), input());
  const id = s.completions[0].id;
  s.currentMemberId = "lea";
  assert.throws(() => changeStatus(s, id, "cancelled"));
  s.currentMemberId = "camille";
  s = changeStatus(s, id, "cancelled");
  assert.deepEqual(trophies(s, "lea"), { firstTasks: [], milestones: [] });
});
test("automatic validation is based on submission time, exactly 72 hours", () => {
  const now = Date.now();
  let s = declare(
    demoState(),
    input({
      performerId: "camille",
      performedAt: new Date(now - 10 * DAY).toISOString(),
    }),
    new Date(now).toISOString(),
  );
  assert.equal(
    autoValidate(s, now + 3 * DAY - 1).completions[0].status,
    "provisional",
  );
  assert.equal(
    autoValidate(s, now + 3 * DAY).completions[0].status,
    "validated",
  );
});
test("duplicate across performers and common rooms needs confirmation", () => {
  const i = input();
  let s = declare(demoState(), i);
  assert.throws(
    () =>
      declare(s, input({ performerId: "alex", performedAt: i.performedAt })),
    /duplicate/,
  );
  s = declare(
    s,
    input({
      performerId: "alex",
      performedAt: i.performedAt,
      confirmDuplicate: true,
    }),
  );
  assert.equal(s.completions.length, 2);
});
test("room initialization grants no points and remains owner-only", () => {
  let s = demoState();
  s = initializeRoom(s, "bathroom");
  assert.equal(roomScore(s, "bathroom"), 100);
  assert.equal(s.completions.length, 0);
  s.currentMemberId = "lea";
  assert.throws(() => initializeRoom(s, "garden"));
});
test("calendar periods use household timezone and Monday boundary", () => {
  assert.equal(
    periodKey("2026-11-22T22:59:00Z", "week", "Europe/Paris"),
    "2026-11-16",
  );
  assert.equal(
    periodKey("2026-11-22T23:00:00Z", "week", "Europe/Paris"),
    "2026-11-23",
  );
  assert.equal(
    periodKey("2026-12-31T23:01:00Z", "year", "Europe/Paris"),
    "2027",
  );
  assert.equal(
    periodKey("2026-10-31T23:01:00Z", "month", "Europe/Paris"),
    "2026-11",
  );
});
test("invalid future date, foreign rooms and members rejected", () => {
  for (const bad of [
    { roomIds: [] },
    { roomIds: ["garden"] },
    { performerId: "other-household" },
    { performedAt: "bad" },
    { performedAt: new Date(Date.now() + DAY).toISOString() },
  ])
    assert.throws(() => declare(demoState(), input(bad)));
});

test("task settings preserve historical points and existing per-room dates", () => {
  let state = declare(demoState(), input());
  const old = state.tasks[0],
    completions = structuredClone(state.completions);
  state = saveTask(state, {
    ...old,
    name: "Aspirer",
    language: "fr",
    difficulty: 3,
    minutes: 40,
    frequencyDays: 14,
    factor: 5,
    roomIds: ["living", "garden"],
  });
  assert.deepEqual(state.completions, completions);
  assert.ok(state.initial[`${old.id}:garden`]);
  // The new assignment is baselined now while the overdue demo task keeps
  // its deadline: the garden shows a score instead of waiting for a date.
  const gardenScore = roomScore(state, "garden");
  assert.ok(gardenScore !== null && gardenScore > 0 && gardenScore < 100);
  assert.equal(state.tasks[0].difficulty, 3);
  state = declare(
    state,
    input({
      requestId: crypto.randomUUID(),
      minutes: 40,
      confirmDuplicate: true,
    }),
  );
  assert.equal(state.completions[0].points, 30);
  assert.equal(state.completions[1].points, 60);
});

test("task creation, one-off recurrence and catalog authorization", () => {
  let state = demoState();
  const { id, ...original } = state.tasks[0];
  const definition = { ...original, name: "Vitres", language: "fr" as const };
  state = saveTask(state, {
    ...definition,
    name: "Vitres",
    language: "fr",
    frequencyDays: null,
  });
  assert.equal(state.tasks.length, 5);
  assert.equal(state.tasks.at(-1)!.frequencyDays, null);
  state.currentMemberId = "alex";
  assert.throws(() => saveTask(state, definition), /forbidden/);
  state.canConfigureTasks = true;
  state = saveTask(state, definition);
  assert.equal(state.tasks.length, 6);
  state.currentMemberId = "lea";
  assert.throws(() => saveTask(state, definition), /forbidden/);
});

test("task icons are manager-only and survive delegated settings edits", () => {
  let state = demoState();
  const base = { ...state.tasks[0], name: "Icône", language: "fr" as const };
  state = saveTask(state, { ...base, icon: "🧹" });
  assert.equal(state.tasks[0].icon, "🧹");
  state.currentMemberId = "alex";
  state.canConfigureTasks = true;
  assert.throws(() => saveTask(state, { ...base, icon: "❌" }), /forbidden/);
  state = saveTask(state, { ...base, name: "Réglage délégué" });
  assert.equal(state.tasks[0].icon, "🧹");
  state.currentMemberId = "camille";
  assert.throws(() => saveTask(state, { ...base, icon: "" }), /invalid_icon/);
  // A single user-perceived character: emoji with variation selectors count
  // as one, while two characters are refused.
  state = saveTask(state, { ...base, icon: "🛏️" });
  assert.equal(state.tasks[0].icon, "🛏️");
  assert.throws(() => saveTask(state, { ...base, icon: "ab" }), /invalid_icon/);
  assert.throws(() => saveTask(state, { ...base, icon: "🚀🚀" }), /invalid_icon/);
  assert.throws(() => saveTask(state, { ...base, icon: "x".repeat(17) }), /invalid_icon/);
});

test("security review clears ambiguous metadata only on an explicit save", () => {
  let state = demoState();
  const original = state.tasks[0];
  state.tasks[0] = {
    ...original,
    icon: "❌",
    originTemplateId: "template",
    suggestedPresets: { bedroom: { minutes: 10, difficulty: 2, frequencyDays: 7, factor: 3 } },
    securityReview: true,
    needsReview: true,
  };
  state = saveTask(state, {
    ...state.tasks[0],
    name: "Reviewed",
    language: "fr",
    icon: undefined,
    originTemplateId: undefined,
    suggestedPresets: undefined,
    securityReview: undefined,
    needsReview: undefined,
    configs: Object.fromEntries(state.tasks[0].roomIds.map((roomId) => [roomId, {
      minutes: 10, difficulty: 2, frequencyDays: 7, factor: 3,
    }])),
  });
  const reviewed = state.tasks[0];
  assert.equal(reviewed.icon, undefined);
  assert.equal(reviewed.originTemplateId, undefined);
  assert.equal(reviewed.suggestedPresets, undefined);
  assert.equal(reviewed.securityReview, undefined);
  assert.equal(reviewed.needsReview, false);

  state.tasks[0] = {
    ...reviewed,
    icon: "🧹",
    originTemplateId: "template",
    suggestedPresets: { bedroom: { minutes: 10, difficulty: 2, frequencyDays: 7, factor: 3 } },
    securityReview: false,
  };
  state = saveTask(state, {
    ...state.tasks[0],
    name: "Normal",
    language: "fr",
    icon: undefined,
    originTemplateId: undefined,
    suggestedPresets: undefined,
    securityReview: undefined,
  });
  assert.equal(state.tasks[0].icon, "🧹");
  assert.equal(state.tasks[0].originTemplateId, "template");
});

test("import copy lookup ignores security-review and archived tasks", () => {
  const state = demoState();
  const task = state.tasks[0];
  state.tasks = [{ ...task, originTemplateId: "template", securityReview: true, archived: false }];
  assert.equal(taskImportCopy(state, "template"), undefined);
  state.tasks[0].securityReview = false;
  assert.equal(taskImportCopy(state, "template")?.id, task.id);
  state.tasks[0].archived = true;
  assert.equal(taskImportCopy(state, "template"), undefined);
});

test("catalog rejects invalid bounds, blank names and foreign rooms", () => {
  const state = demoState(),
    task = {
      ...state.tasks[0],
      name: state.tasks[0].name.fr!,
      language: "fr" as const,
    };
  for (const invalid of [
    { difficulty: 0 },
    { difficulty: 6 },
    { minutes: 0 },
    { minutes: 1441 },
    { factor: -1 },
    { factor: 6 },
    { factor: 1.5 },
    { frequencyDays: 0 },
    { frequencyDays: 3651 },
    { frequencyDays: -0.5 },
    { name: " " },
    { name: "x".repeat(121) },
    { roomIds: [] },
    { roomIds: ["living", "living"] },
    { roomIds: ["foreign-room"] },
    { id: "foreign-task" },
  ]) {
    assert.throws(() => saveTask(state, { ...task, ...invalid }));
  }
  // Zero impact and fractional (several times a day) frequencies are valid.
  assert.doesNotThrow(() => saveTask(state, { ...task, factor: 0 }));
  assert.doesNotThrow(() =>
    saveTask(state, { ...task, frequencyDays: 1 / 3 }),
  );
  assert.doesNotThrow(() => saveTask(state, { ...task, frequencyDays: 365 }));
});

test("names require only the input language and renaming invalidates outdated translations", () => {
  let state = demoState();
  const base = { ...state.tasks[0], name: "Aspirer", language: "fr" as const };
  state = saveTask(state, base);
  assert.deepEqual(state.tasks[0].name, { fr: "Aspirer" });
  assert.equal(
    availableTasks(state, "en").some((task) => task.id === "vacuum"),
    false,
  );
  assert.equal(availableTasks(state, "fr").length, 4);
  state.tasks[0].name.en = "Vacuum";
  const revision = state.tasks[0].revision;
  state = saveTask(state, { ...base, minutes: 40 });
  assert.equal(state.tasks[0].name.en, "Vacuum");
  assert.equal(state.tasks[0].revision, revision);
  state = saveTask(state, { ...base, name: "Vacuum again", language: "en" });
  assert.deepEqual(state.tasks[0].name, { en: "Vacuum again" });
  assert.equal(state.tasks[0].sourceLanguage, "en");
  assert.equal(
    availableTasks(state, "fr").some((task) => task.id === "vacuum"),
    false,
  );
});

test("per-room settings determine totals, due dates and cleanliness independently", async () => {
  const { configFor, taskTotals } = await import("../src/domain.ts");
  const s = demoState(),
    task = s.tasks[0];
  task.configs = {
    living: { minutes: 7, difficulty: 3, frequencyDays: 1, factor: 5 },
    bedroom: { minutes: 9, difficulty: 2, frequencyDays: 14, factor: 1 },
  };
  assert.deepEqual(taskTotals(s, task), { minutes: 16, points: 20 });
  const next = declare(s, {
    requestId: "calculated",
    taskId: task.id,
    performerId: "lea",
    roomIds: ["living"],
    performedAt: new Date().toISOString(),
    minutes: 999,
  });
  assert.equal(next.completions.at(-1)!.minutes, 7);
  assert.equal(next.completions.at(-1)!.points, 11);
  assert.equal(next.completions.at(-1)!.roomDetails![0].factor, 5);
  assert.equal(configFor(task, "bedroom")!.frequencyDays, 14);
  s.initial["vacuum:living"] = new Date(Date.now() - 3 * DAY).toISOString();
  s.initial["vacuum:bedroom"] = new Date(Date.now() - 3 * DAY).toISOString();
  assert.equal(roomScore(s, "living"), 0);
  assert.equal(roomScore(s, "bedroom"), 100);
  const before = houseScore(s);
  s.rooms.find((r) => r.id === "living")!.archived = true;
  assert.notEqual(houseScore(s), before);
});

test("room suggestions only include translated, active tasks with a copied compatible preset", async () => {
  const { suggestedRoomTasks } = await import("../src/domain.ts");
  const state = demoState();
  state.rooms.push({
    id: "bedroom-2",
    type: "bedroom",
    name: { fr: "Chambre 2", en: "Bedroom 2" },
    icon: "🛏️",
  });
  assert.deepEqual(suggestedRoomTasks(state, "bedroom-2", "fr"), []);
  const task = state.tasks[0];
  task.suggestedPresets = {
    bedroom: { minutes: 10, difficulty: 3, frequencyDays: 7, factor: 3 },
  };
  assert.deepEqual(
    suggestedRoomTasks(state, "bedroom-2", "fr").map((t) => t.id),
    [task.id],
  );
  delete task.name.en;
  assert.deepEqual(suggestedRoomTasks(state, "bedroom-2", "en"), []);
  task.archived = true;
  assert.deepEqual(suggestedRoomTasks(state, "bedroom-2", "fr"), []);
});

test("effort multipliers preserve half points until the final sum", () => {
  assert.deepEqual([1, 2, 3].map(level => points(level, 10)), [8, 10, 15]);
  assert.throws(() => points(4, 10));
  const state = demoState();
  const task = state.tasks[0];
  const config = { minutes: 7, difficulty: 3, factor: 5, frequencyDays: 7 };
  task.configs = { living: config, bedroom: { ...config, minutes: 9 } };
  assert.equal(taskTotals(state, task, ["living"]).points, 11);
  assert.equal(taskTotals(state, task, ["living", "bedroom"]).points, 24);
});

test("zero-impact tasks keep the room clean without weighing the score", () => {
  const state = demoState();
  const task = state.tasks[0];
  state.initial = {};
  task.configs = {
    living: { minutes: 10, difficulty: 2, factor: 0, frequencyDays: 7 },
    bedroom: { minutes: 10, difficulty: 2, factor: 0, frequencyDays: 7 },
  };
  const now = Date.now();
  assert.equal(roomScore(state, "living", now), 100);
  state.completions.push({
    id: "c1",
    requestId: "r1",
    taskId: task.id,
    performerId: "lea",
    authorId: "lea",
    roomIds: ["living", "bedroom"],
    performedAt: new Date(now).toISOString(),
    createdAt: new Date(now).toISOString(),
    minutes: 20,
    points: 20,
    status: "validated",
  });
  // All weights are zero: overdue or not, the room stays at 100.
  assert.equal(roomScore(state, "living", now), 100);
});

test("frequency labels cover several times a day through yearly", () => {
  assert.equal(frequencyText(null, "fr"), "Ponctuelle");
  assert.equal(frequencyText(1, "fr"), "Tous les jours");
  assert.equal(frequencyText(1 / 3, "fr"), "3 fois par jour");
  assert.equal(frequencyText(0.5, "en"), "2 times a day");
  assert.equal(frequencyText(7, "fr"), "Hebdomadaire");
  assert.equal(frequencyText(30, "fr"), "Mensuelle");
  assert.equal(frequencyText(365, "en"), "Yearly");
  assert.equal(frequencyText(14, "fr"), "Tous les 14 jours");
  assert.deepEqual(frequencyMode(1 / 3), { mode: "daily", count: 3 });
  assert.deepEqual(frequencyMode(14), { mode: "other", count: 14 });
  assert.equal(frequencyDaysOf("daily", 3), 1 / 3);
  assert.equal(frequencyDaysOf("yearly", 1), 365);
  assert.equal(frequencyDaysOf("one-off", 1), null);
});

test("monthly and yearly frequencies use calendar periods for due dates", () => {
  const Jan31 = "2026-01-31T12:00:00.000Z";
  assert.equal(
    new Date(nextDue(Jan31, { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 30, frequencyMode: "monthly", frequencyCount: 1 }))
      .getUTCMonth(),
    1, // February: one calendar month, not 30 days shifted to March 2.
  );
  assert.equal(
    new Date(nextDue(Jan31, { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 365, frequencyMode: "yearly", frequencyCount: 1 }))
      .getUTCFullYear(),
    2027,
  );
  // Legacy or custom cadences keep the day-based computation.
  assert.equal(
    nextDue(Jan31, { minutes: 10, difficulty: 2, factor: 3, frequencyDays: 14 }),
    Date.parse(Jan31) + 14 * DAY,
  );
});

test("unlisted tasks stay out of catalogs but remain in lookups", () => {
  const state = demoState();
  const adhoc = {
    ...state.tasks[0],
    id: "adhoc-1",
    name: { fr: "Mettre la table" },
    adhoc: true,
    frequencyDays: null,
  };
  state.tasks.push(adhoc);
  assert.equal(availableTasks(state, "fr").some((t) => t.id === "adhoc-1"), true);
  assert.equal(listedTasks(state, "fr").some((t) => t.id === "adhoc-1"), false);
  assert.equal(state.tasks.find((t) => t.id === "adhoc-1")?.name.fr, "Mettre la table");
});

test("task need follows the assignment frequency and the most urgent room", () => {
  const state = demoState();
  const now = Date.parse("2026-12-19T12:00:00.000Z");
  const task = state.tasks[0];
  state.initial = {
    "vacuum:living": new Date(now - 3 * DAY).toISOString(),
    "vacuum:bedroom": new Date(now - 5 * DAY).toISOString(),
  };
  assert.ok(Math.abs(roomTaskNeed(state, task, "living", now) - (3 / 7) * 100) < 0.001);
  assert.ok(Math.abs(roomTaskNeed(state, task, "bedroom", now) - (5 / 7) * 100) < 0.001);
  assert.ok(Math.abs(taskNeed(state, task, now) - (5 / 7) * 100) < 0.001);
  assert.equal(taskDueDate(state, task, "living"), now + 4 * DAY);
  state.initial["vacuum:living"] = new Date(now - 8 * DAY).toISOString();
  assert.equal(roomTaskNeed(state, task, "living", now), 100);

  const oneOff = { ...task, id: "one-off", frequencyDays: null, roomIds: ["living"] };
  state.tasks.push(oneOff);
  delete state.initial["one-off:living"];
  assert.equal(roomTaskNeed(state, oneOff, "living", now), 100);
  state.initial["one-off:living"] = new Date(now).toISOString();
  assert.equal(roomTaskNeed(state, oneOff, "living", now), 0);
  // A one-off task has no next due date: never show the completion date.
  assert.equal(taskDueDate(state, oneOff, "living"), null);
});

test("daily ranking uses the household calendar day", () => {
  const state = demoState();
  const performedAt = "2026-12-19T23:30:00Z";
  state.completions = [{
    id: "day-entry",
    requestId: "day-request",
    taskId: "vacuum",
    performerId: "alex",
    authorId: "alex",
    roomIds: ["living"],
    performedAt,
    createdAt: performedAt,
    minutes: 20,
    points: 30,
    status: "validated",
  }];
  assert.equal(periodKey(performedAt, "day", "Europe/Paris"), "2026-12-20");
  assert.equal(ranking(state, "day", "2026-12-20T12:00:00Z").find((member) => member.id === "alex")?.points, 30);
  assert.equal(ranking(state, "day", "2026-12-19T12:00:00Z").find((member) => member.id === "alex")?.points, 0);
});

test("rooms are ordered by cleanliness and then by task need", () => {
  const state = demoState();
  const now = Date.parse("2026-12-19T12:00:00Z");
  state.initial = {
    "vacuum:living": new Date(now - 8 * DAY).toISOString(),
    "vacuum:bedroom": new Date(now).toISOString(),
    "counter:kitchen": new Date(now).toISOString(),
    "bath:bathroom": new Date(now).toISOString(),
    "garden-task:garden": new Date(now).toISOString(),
  };
  const ordered = roomsByNecessity(state, now).map((room) => room.id);
  assert.equal(ordered[0], "living");
  assert.ok(ordered.indexOf("living") < ordered.indexOf("bedroom"));
});

test("authors and household managers can delete completions, other members cannot", () => {
  const authorState = demoState();
  authorState.currentMemberId = "alex";
  let state = declare(authorState, input({ performerId: "alex" }));
  const id = state.completions[0].id;
  state.currentMemberId = "lea";
  assert.throws(() => deleteCompletion(state, id), /forbidden/);
  state.currentMemberId = "alex";
  state = deleteCompletion(state, id);
  assert.equal(state.completions.length, 0);

  state = declare(demoState(), input({ performerId: "alex" }));
  state.members.find((member) => member.id === "lea")!.canManage = true;
  state.currentMemberId = "lea";
  state = deleteCompletion(state, state.completions[0].id);
  assert.equal(state.completions.length, 0);
});

test("points evolution follows calendar buckets and includes provisional points", () => {
  const state = demoState();
  const completion = {
    id: "evolution-entry",
    requestId: "evolution-request",
    taskId: "vacuum",
    performerId: "alex",
    authorId: "alex",
    roomIds: ["living"],
    performedAt: "2026-12-19T23:30:00Z",
    createdAt: "2026-12-19T23:30:00Z",
    minutes: 20,
    points: 30,
    status: "provisional" as const,
  };
  state.completions = [completion];
  const now = new Date("2026-12-20T12:00:00Z");
  const day = pointsEvolution(state, "day", now);
  assert.equal(day.buckets.length, 24);
  assert.equal(day.buckets[0], "2026-12-20T00");
  assert.equal(day.members.find((member) => member.id === "alex")?.points.at(-1), 30);
  assert.equal(day.members.find((member) => member.id === "alex")?.provisional.at(-1), 30);
  const week = pointsEvolution(state, "week", now);
  assert.equal(week.buckets.length, 7);
  assert.equal(week.buckets[0], "2026-12-14");
  assert.equal(week.members.find((member) => member.id === "alex")?.points.at(-1), 30);
  const year = pointsEvolution(state, "year", now);
  assert.equal(year.buckets.length, 12);
  assert.equal(year.members.find((member) => member.id === "alex")?.points.at(-1), 30);
  state.completions[0].status = "rejected";
  assert.equal(pointsEvolution(state, "day", now).members.find((member) => member.id === "alex")?.points.at(-1), 0);
});

test("task buttons use the cleanliness of the most urgent configured room", () => {
  const state = demoState();
  const now = Date.parse("2026-12-19T12:00:00Z");
  state.initial = {
    "vacuum:living": new Date(now - 14 * DAY).toISOString(),
    "vacuum:bedroom": new Date(now).toISOString(),
  };
  // Living is overdue (need 100 %), bedroom was just done (need 0 %): the
  // task reads as its most urgent room, not as an average of room scores.
  assert.equal(taskCleanliness(state, state.tasks[0], now), 0);
  state.initial["vacuum:living"] = new Date(now).toISOString();
  assert.equal(taskCleanliness(state, state.tasks[0], now), 100);
  state.initial["vacuum:bedroom"] = new Date(now - 3.5 * DAY).toISOString();
  assert.equal(taskCleanliness(state, state.tasks[0], now), 50);
});

test("rolling twelve months include the current month and eleven previous months", () => {
  const now = new Date("2027-01-15T12:00:00Z");
  assert.deepEqual(rollingMonthKeys(now, "Europe/Paris"), [
    "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07",
    "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01",
  ]);
  const state = demoState();
  state.completions = [
    { ...state.completions[0], id: "old", requestId: "old", performerId: "alex", authorId: "alex", taskId: "vacuum", roomIds: ["living"], performedAt: "2026-02-10T12:00:00Z", createdAt: "2026-02-10T12:00:00Z", points: 10, status: "validated" },
    { ...state.completions[0], id: "outside", requestId: "outside", performerId: "alex", authorId: "alex", taskId: "vacuum", roomIds: ["living"], performedAt: "2026-01-10T12:00:00Z", createdAt: "2026-01-10T12:00:00Z", points: 20, status: "validated" },
  ];
  const evolution = pointsEvolution(state, "12months", now);
  assert.equal(evolution.buckets.length, 12);
  assert.equal(evolution.buckets[0], "2026-02");
  assert.equal(evolution.buckets.at(-1), "2027-01");
  assert.equal(evolution.members.find((member) => member.id === "alex")?.points.at(-1), 10);
  assert.equal(ranking(state, "12months", now.toISOString()).find((member) => member.id === "alex")?.points, 10);
});

test("trophy entries expose first-task and contribution milestones", () => {
  const state = demoState();
  state.completions = Array.from({ length: 5 }, (_, index) => ({
    id: `trophy-${index}`,
    requestId: `trophy-request-${index}`,
    taskId: index === 0 ? "vacuum" : `task-${index}`,
    performerId: "alex",
    authorId: "alex",
    roomIds: ["living"],
    performedAt: new Date(Date.now() - index * DAY).toISOString(),
    createdAt: new Date(Date.now() - index * DAY).toISOString(),
    minutes: 10,
    points: 10,
    status: "validated" as const,
  }));
  state.tasks.push(...Array.from({ length: 4 }, (_, index) => ({
    ...state.tasks[0], id: `task-${index + 1}`, name: { fr: `Tâche ${index + 1}` },
  })));
  assert.deepEqual(trophyEntries(state, "alex"), [
    { kind: "first-task", taskId: "vacuum" },
    { kind: "first-task", taskId: "task-1" },
    { kind: "first-task", taskId: "task-2" },
    { kind: "first-task", taskId: "task-3" },
    { kind: "first-task", taskId: "task-4" },
    { kind: "milestone", milestone: 5 },
  ]);
});
