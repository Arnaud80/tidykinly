import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { escapeHtml as esc } from "../src/html.ts";
import { demoState } from "../src/demo.ts";
import type { State, TaskConfig, TaskTemplate, RoomType } from "../src/domain.ts";

// src/catalog.ts transitively imports a CSS file (Vite handles it, Node does
// not); stub CSS loads before importing the renderer under test.
registerHooks({
  load(url, context, nextLoad) {
    if (url.endsWith(".css")) {
      return { format: "module", source: "export default {};", shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});
const { configFields, taskEditor, templateEditor } = await import("../src/catalog.ts");

// Stored HTML injection through task.configs[roomId].frequencyCount and
// template preset frequencyCount (security report 20261226-174125-1870d0,
// section 4). src/api.ts casts legacy snapshot JSON without runtime
// validation, so a stored frequencyCount can be an arbitrary string even
// though the TaskConfig type declares a number. The shared renderer
// configFields interpolates it into the value attribute of the frequencyCount
// input; every editor (direct task, per-room, template preset, import and the
// dynamic re-renders of bindConfigForm) goes through that one function.
//
// The payload below breaks out of the value attribute and injects a link, an
// input and an event-handler attribute. Casts simulate the unvalidated legacy
// JSON; the hardened 0.22.3 SQL chain refuses such writes, so renderer
// reproduction seeds them directly, as legacy data would arrive.
const payload =
  '1"><a href="https://evil.example/phish">Click</a><input name="inject" onfocus="alert(1)" data-x="';
const asCount = (value: unknown) => value as number;

const maliciousConfig = (): TaskConfig => ({
  minutes: 10,
  difficulty: 2,
  factor: 3,
  frequencyDays: 7 / 3,
  frequencyMode: "weekly",
  frequencyCount: asCount(payload),
});
const legitimateConfig = (): TaskConfig => ({
  minutes: 10,
  difficulty: 2,
  factor: 3,
  frequencyDays: 7 / 3,
  frequencyMode: "weekly",
  frequencyCount: 3,
});

// Minimal start-tag scanner for the generated markup: every attribute value
// in these templates is double-quoted, so an attribute-breaking payload that
// reached the HTML unescaped would surface as extra tags, attribute names or
// truncated values compared with a benign render of the same editor.
type ScannedTag = { tag: string; attrs: [string, string | null][] };
function scanTags(html: string): ScannedTag[] {
  const tags: ScannedTag[] = [];
  const re = /<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=\/>]+(?:\s*=\s*"[^"]*")?)*?)\s*\/?>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const attrs = [...match[2].matchAll(/([^\s=\/>]+)(?:\s*=\s*"([^"]*)")?/g)].map(
      (attr) => [attr[1], attr[2] ?? null] as [string, string | null],
    );
    tags.push({ tag: match[1].toLowerCase(), attrs });
  }
  return tags;
}

function inputValue(html: string, name: string): string[] {
  return scanTags(html)
    .filter(
      (entry) =>
        entry.tag === "input" &&
        entry.attrs.some(([attr, value]) => attr === "name" && value === name),
    )
    .map(
      (entry) =>
        entry.attrs.find(([attr]) => attr === "value")?.[1] ?? "",
    );
}

// The malicious render must produce exactly the same tags and attribute names
// as the benign render: no injected link, input or event attribute, and the
// payload survives only as inert escaped text inside the value attribute.
function assertInert(maliciousHtml: string, benignHtml: string, prefix: string) {
  const shape = (html: string) =>
    scanTags(html).map((entry) => ({
      tag: entry.tag,
      attrs: entry.attrs.map(([attr]) => attr),
    }));
  assert.deepEqual(
    shape(maliciousHtml),
    shape(benignHtml),
    "malicious render must not add tags or attributes",
  );
  for (const entry of scanTags(maliciousHtml)) {
    for (const [attr] of entry.attrs) {
      assert.doesNotMatch(attr, /^on/i, `event attribute ${attr} injected`);
    }
  }
  assert.ok(!maliciousHtml.includes('"><a href='), "raw attribute breakout");
  assert.ok(!maliciousHtml.includes('onfocus="'), "raw event handler attribute");
  const values = inputValue(maliciousHtml, `${prefix}-frequencyCount`);
  assert.ok(values.length > 0, `no ${prefix}-frequencyCount input rendered`);
  for (const value of values) {
    assert.equal(value, esc(payload), "payload must render as inert escaped text");
  }
}

test("configFields escapes an attribute-breaking stored frequencyCount", () => {
  const malicious = configFields(maliciousConfig(), "bulk", "fr");
  const benign = configFields(legitimateConfig(), "bulk", "fr");
  assertInert(malicious, benign, "bulk");
});

test("taskEditor renders stored per-room and bulk frequencyCount as inert text", () => {
  const state = demoState();
  const task = state.tasks.find((entry) => entry.id === "vacuum")!;
  task.configs = { living: maliciousConfig(), bedroom: legitimateConfig() };
  const html = taskEditor(state, "fr", task.id);
  const benignState = demoState();
  const benignTask = benignState.tasks.find((entry) => entry.id === "vacuum")!;
  benignTask.configs = { living: legitimateConfig(), bedroom: legitimateConfig() };
  const benign = taskEditor(benignState, "fr", benignTask.id);
  // Bulk fields copy the first stored config; the living room renders its own.
  assertInert(html, benign, "bulk");
  assertInert(html, benign, "room-living");
  // The untouched bedroom config keeps its legitimate numeric value.
  assert.deepEqual(inputValue(html, "room-bedroom-frequencyCount"), ["3"]);
});

test("taskEditor escapes a legacy top-level frequencyCount string", () => {
  // Legacy tasks without nested configs read frequencyCount from the top-level
  // task through configFor (src/domain.ts).
  const state = demoState();
  const task = state.tasks.find((entry) => entry.id === "vacuum")!;
  delete task.configs;
  task.frequencyMode = "weekly";
  task.frequencyCount = asCount(payload);
  const html = taskEditor(state, "fr", task.id);
  const benignState = demoState();
  const benignTask = benignState.tasks.find((entry) => entry.id === "vacuum")!;
  delete benignTask.configs;
  benignTask.frequencyMode = "weekly";
  benignTask.frequencyCount = 3;
  const benign = taskEditor(benignState, "fr", benignTask.id);
  assertInert(html, benign, "bulk");
  assertInert(html, benign, "room-living");
  assertInert(html, benign, "room-bedroom");
});

test("templateEditor renders a malicious preset frequencyCount as inert text", () => {
  const types: RoomType[] = [
    { type: "bedroom", name: { fr: "Chambre", en: "Bedroom" }, icon: "🛏️", active: true },
  ];
  const model = (config: TaskConfig): TaskTemplate => ({
    id: "template-1",
    name: { fr: "Modèle", en: "Template" },
    presets: { bedroom: config },
    published: true,
    isDefault: false,
    revision: 1,
  });
  const html = templateEditor("fr", model(maliciousConfig()), types);
  const benign = templateEditor("fr", model(legitimateConfig()), types);
  // Bulk fields copy the first preset; the bedroom type renders its own preset.
  assertInert(html, benign, "bulk");
  assertInert(html, benign, "type-bedroom");
});

test("legitimate numeric frequencyCount and cadence render unchanged", () => {
  // Stored mode + count take precedence and are preserved exactly.
  const weekly = configFields(legitimateConfig(), "bulk", "fr");
  assert.deepEqual(inputValue(weekly, "bulk-frequencyCount"), ["3"]);
  assert.match(weekly, /<option value="weekly" selected>/);

  // Legacy canonical day values derive the same mode and count as before.
  const cases: [number | null, string, string][] = [
    [7, "weekly", "1"],
    [1, "daily", "1"],
    [1 / 3, "daily", "3"],
    [30, "monthly", "1"],
    [365, "yearly", "1"],
    [14, "other", "14"],
    [2.5, "other", "2.5"],
    [null, "one-off", "1"],
  ];
  for (const [days, mode, count] of cases) {
    const html = configFields(
      { minutes: 10, difficulty: 2, factor: 3, frequencyDays: days as number },
      "bulk",
      "fr",
    );
    assert.deepEqual(inputValue(html, "bulk-frequencyCount"), [count], `days=${days}`);
    assert.match(html, new RegExp(`<option value="${mode}" selected>`), `days=${days}`);
  }

  // Escaping never alters a legitimate numeric rendering.
  assert.equal(esc(3), "3");
  assert.equal(esc(2.5), "2.5");
  assert.equal(esc(1 / 3), String(1 / 3));
});

test("post-import editor keeps the imported numeric cadence", () => {
  // A task imported from a template carries originTemplateId and independent
  // configs; opening its editor must show the stored numeric count unchanged.
  const state: State = demoState();
  const task = state.tasks.find((entry) => entry.id === "vacuum")!;
  task.originTemplateId = "template-1";
  task.configs = { living: legitimateConfig(), bedroom: legitimateConfig() };
  const html = taskEditor(state, "fr", task.id);
  assert.deepEqual(inputValue(html, "bulk-frequencyCount"), ["3"]);
  assert.deepEqual(inputValue(html, "room-living-frequencyCount"), ["3"]);
  assert.deepEqual(inputValue(html, "room-bedroom-frequencyCount"), ["3"]);
  assert.match(html, /<option value="weekly" selected>/g);
});
