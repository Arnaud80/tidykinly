import { test } from "node:test";
import assert from "node:assert/strict";
import { taskActionCard } from "../src/ui/task-action.ts";

const args = {
  id: "vacuum",
  name: "Vacuum",
  subtitle: "Due date",
  icon: "🧹",
  cleanliness: 48,
} as const;

test("task cards describe necessity and show the task cleanliness as the percentage", () => {
  const now = taskActionCard({ ...args, due: true, lang: "fr" });
  assert.match(now, /^<button/);
  assert.match(now, /À faire maintenant · 48 %/);
  assert.equal((now.match(/<button/g) ?? []).length, 1);

  const later = taskActionCard({ ...args, due: false, lang: "fr" });
  assert.match(later, /A prévoir · 48 %/);
  assert.match(later, /is-planned/);

  const englishNow = taskActionCard({ ...args, due: true, lang: "en" });
  assert.match(englishNow, /Do it now · 48 %/);
  const englishLater = taskActionCard({ ...args, due: false, lang: "en" });
  assert.match(englishLater, /To plan · 48 %/);
});
