import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { v8ToLcov } from "../scripts/lib/coverage-lcov.mjs";

// Builds a minimal V8 coverage report for one source file and checks the LCOV
// conversion: innermost range wins, covered lines get DA:<line>,1, lines only
// inside never-executed ranges get DA:<line>,0, and files outside the
// first-party source dirs are excluded.
test("v8ToLcov converts nested ranges to per-line LCOV and filters sources", () => {
  const root = mkdtempSync(join(tmpdir(), "tidykinly-cov-"));
  mkdirSync(join(root, "src"), { recursive: true });
  mkdirSync(join(root, "tests"), { recursive: true });
  const source = "const a = 1;\nif (a) {\n  covered();\n}\nnever();\n";
  const srcPath = join(root, "src", "foo.ts");
  writeFileSync(srcPath, source);
  const testPath = join(root, "tests", "foo.test.ts");
  writeFileSync(testPath, "// test\n");
  const v8Dir = join(root, "v8");
  mkdirSync(v8Dir);

  const off = (needle: string) => source.indexOf(needle);
  const report = {
    result: [
      {
        scriptId: "1",
        url: pathToFileURL(srcPath).href,
        functions: [
          {
            functionName: "",
            isBlockCoverage: true,
            ranges: [
              { startOffset: 0, endOffset: source.length, count: 1 },
              { startOffset: off("covered();"), endOffset: off("covered();") + "covered();".length, count: 1 },
              { startOffset: off("never();"), endOffset: off("never();") + "never();".length, count: 0 },
            ],
          },
        ],
      },
      {
        scriptId: "2",
        url: pathToFileURL(testPath).href,
        functions: [{ functionName: "", isBlockCoverage: true, ranges: [{ startOffset: 0, endOffset: 8, count: 1 }] }],
      },
    ],
  };
  writeFileSync(join(v8Dir, "coverage-1.json"), JSON.stringify(report));

  const { lcov, files, linesCovered, linesTotal } = v8ToLcov({ v8Dir, root });
  assert.equal(files, 1, "only src/** files are reported");
  assert.ok(lcov.startsWith("TN:\nSF:src/foo.ts\n"));
  assert.ok(lcov.includes("DA:1,1"));
  assert.ok(lcov.includes("DA:3,1"), "executed inner block line is covered");
  assert.ok(lcov.includes("DA:5,0"), "never-executed line is uncovered");
  assert.ok(lcov.includes("LF:5"));
  assert.ok(lcov.includes("LH:4"));
  assert.ok(lcov.endsWith("end_of_record\n"));
  assert.equal(linesTotal, 5);
  assert.equal(linesCovered, 4);
  assert.ok(!lcov.includes("tests/"), "test files are excluded from the report");
});

test("v8ToLcov merges duplicate V8 entries for the same file", () => {
  const root = mkdtempSync(join(tmpdir(), "tidykinly-cov-"));
  mkdirSync(join(root, "src"), { recursive: true });
  const source = "one();\ntwo();\n";
  const srcPath = join(root, "src", "bar.ts");
  writeFileSync(srcPath, source);
  const v8Dir = join(root, "v8");
  mkdirSync(v8Dir);
  const entry = (count: number) => ({
    result: [
      {
        scriptId: "1",
        url: pathToFileURL(srcPath).href,
        functions: [{ functionName: "", isBlockCoverage: true, ranges: [{ startOffset: 0, endOffset: source.length, count: 1 }, { startOffset: source.indexOf("two();"), endOffset: source.length, count }] }],
      },
    ],
  });
  writeFileSync(join(v8Dir, "a.json"), JSON.stringify(entry(0)));
  writeFileSync(join(v8Dir, "b.json"), JSON.stringify(entry(1)));
  const { lcov } = v8ToLcov({ v8Dir, root });
  assert.ok(lcov.includes("DA:2,1"), "a covered duplicate entry wins over an uncovered one");
  assert.ok(lcov.includes("LH:2"));
});

test("v8ToLcov ignores non-file URLs and empty reports", () => {
  const root = mkdtempSync(join(tmpdir(), "tidykinly-cov-"));
  const v8Dir = join(root, "v8");
  mkdirSync(v8Dir);
  writeFileSync(join(v8Dir, "a.json"), JSON.stringify({ result: [{ scriptId: "1", url: "node:internal/test", functions: [] }] }));
  writeFileSync(join(v8Dir, "notes.txt"), "not json");
  const { lcov, files, linesTotal } = v8ToLcov({ v8Dir, root });
  assert.equal(files, 0);
  assert.equal(linesTotal, 0);
  assert.equal(lcov, "TN:\n");
});
