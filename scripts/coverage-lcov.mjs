#!/usr/bin/env node
// CLI wrapper: runs the unit tests with Node's built-in V8 coverage
// (NODE_V8_COVERAGE) and writes coverage/lcov.info via scripts/lib. The thin
// wrapper itself is excluded from coverage (sonar.coverage.exclusions); it is
// exercised by the SonarCloud CI job on every run.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { v8ToLcov } from "./lib/coverage-lcov.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const coverageDir = resolve(root, "coverage");
const v8Dir = resolve(coverageDir, ".v8");
const lcovPath = resolve(coverageDir, "lcov.info");

rmSync(v8Dir, { recursive: true, force: true });
mkdirSync(v8Dir, { recursive: true });

const tests = readdirSync(resolve(root, "tests")).filter((name) => name.endsWith(".test.ts")).map((name) => resolve(root, "tests", name));
if (!tests.length) throw new Error("no unit tests found");

const run = spawnSync(process.execPath, ["--experimental-strip-types", "--test", ...tests], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, NODE_V8_COVERAGE: v8Dir },
});
if (run.status !== 0) {
  console.error("Unit tests failed; no coverage report written.");
  process.exit(run.status ?? 1);
}

const { lcov, files, linesCovered, linesTotal } = v8ToLcov({ v8Dir, root });
writeFileSync(lcovPath, lcov);
rmSync(v8Dir, { recursive: true, force: true });
const pct = linesTotal ? ((linesCovered / linesTotal) * 100).toFixed(1) : "0.0";
console.log(`coverage/lcov.info written: ${files} files, ${linesCovered}/${linesTotal} lines covered (${pct}%)`);
