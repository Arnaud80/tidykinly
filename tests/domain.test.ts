import { test } from "node:test";
import assert from "node:assert/strict";
import { demoState } from "../src/demo.ts";
import {
  DAY,
  saveTask,
  availableTasks,
  autoValidate,
  changeStatus,
  declare,
  houseScore,
  initializeRoom,
  latest,
  periodKey,
  points,
  taskTotals,
  ranking,
  roomScore,
  scoreStatus,
  trophies,
} from "../src/domain.ts";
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
  assert.equal(roomScore(s, "bathroom", now), null);
  assert.equal(houseScore(s, now), 75);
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
    completions = structuredClone(state.completions),
    initial = { ...state.initial };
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
  assert.deepEqual(state.initial, initial);
  assert.equal(roomScore(state, "garden"), null);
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
    { factor: 0 },
    { factor: 1.5 },
    { frequencyDays: 0 },
    { frequencyDays: 3651 },
    { frequencyDays: 1.5 },
    { name: " " },
    { name: "x".repeat(121) },
    { roomIds: [] },
    { roomIds: ["living", "living"] },
    { roomIds: ["foreign-room"] },
    { id: "foreign-task" },
  ]) {
    assert.throws(() => saveTask(state, { ...task, ...invalid }));
  }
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
