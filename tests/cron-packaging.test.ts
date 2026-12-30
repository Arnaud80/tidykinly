import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const entry = "api/cron-notifications.mjs";

async function localDependencies(file: string, seen = new Set<string>()): Promise<Set<string>> {
  if (seen.has(file)) return seen;
  seen.add(file);
  const source = await readFile(resolve(root, file), "utf8");
  const specifiers = [
    ...[...source.matchAll(/(?:\bimport|\bexport)\s+(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g)],
    ...[...source.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)],
  ].map((match) => match[1]);
  for (const specifier of specifiers) {
    if (!specifier.startsWith(".")) continue;
    const dependency = relative(root, resolve(root, dirname(file), specifier)).split(sep).join("/");
    assert.ok(!dependency.startsWith(".."), `${file}: local import escapes the project: ${specifier}`);
    await localDependencies(dependency, seen);
  }
  return seen;
}

function expandBraces(pattern: string): string[] {
  const match = pattern.match(/^(.*)\{([^}]+)\}(.*)$/);
  if (!match) return [pattern];
  return match[2].split(",").flatMap((part) => expandBraces(`${match[1]}${part}${match[3]}`));
}

test("cron packaging declares every TypeScript runtime dependency", async () => {
  const config = JSON.parse(await readFile(resolve(root, "vercel.json"), "utf8"));
  const includeFiles = config.functions?.[entry]?.includeFiles;
  assert.equal(typeof includeFiles, "string", "Vercel schema requires includeFiles to be a string");

  const dependencies = await localDependencies(entry);
  for (const required of [
    "server/cron-notifications.mjs",
    "server/notification-dispatch.mjs",
    "server/email-templates.mjs",
    "server/recap-email-templates.mjs",
    "server/push-messages.mjs",
  ]) {
    assert.ok(dependencies.has(required), `dependency traversal missed ${required}`);
  }

  // Vercel's Node file trace does not follow these TypeScript imports from the
  // serverless .mjs chain. Keep the explicit include list exact: every runtime
  // TypeScript dependency must be packaged, without broad unrelated src files.
  const typescriptDependencies = [...dependencies].filter((file) => file.endsWith(".ts")).sort();
  assert.deepEqual(typescriptDependencies, ["src/domain.ts", "src/notification-domain.ts"]);
  assert.deepEqual(expandBraces(includeFiles).sort(), typescriptDependencies);
  for (const file of expandBraces(includeFiles)) {
    assert.ok(dependencies.has(file), `includeFiles contains an unrelated file: ${file}`);
  }
});
