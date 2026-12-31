// Pure V8-coverage → LCOV conversion, kept separate from the CLI wrapper so
// unit tests can exercise it. The report only covers first-party runtime
// sources (src/, server/, api/, scripts/); tests, maquettes, node_modules and
// dist are excluded.

import { readdirSync, readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

export const defaultSourceDirs = ["src", "server", "api", "scripts"];

const lineStarts = (text) => {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === "\n") starts.push(i + 1);
  return starts;
};

const offsetToLine = (starts, offset) => {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (starts[mid] <= offset) low = mid;
    else high = mid - 1;
  }
  return low + 1; // 1-based line number
};

/**
 * Convert the V8 coverage JSON files in `v8Dir` into one LCOV report string.
 * `root` is the repository root and `sourceDirs` the first-party directories to
 * keep. Returns { lcov, files, linesCovered, linesTotal }.
 */
export function v8ToLcov({ v8Dir, root, sourceDirs = defaultSourceDirs }) {
  const records = new Map();
  for (const file of readdirSync(v8Dir)) {
    if (!file.endsWith(".json")) continue;
    const report = JSON.parse(readFileSync(`${v8Dir}/${file}`, "utf8"));
    for (const script of report.result || []) {
      if (!script.url?.startsWith("file://")) continue;
      const path = fileURLToPath(script.url);
      const rel = relative(root, path);
      if (rel.startsWith("..") || !sourceDirs.some((dir) => rel === dir || rel.startsWith(`${dir}/`))) continue;
      const source = readFileSync(path, "utf8");
      const starts = lineStarts(source);
      const lineCount = starts.length;
      // V8 ranges are hierarchical: the innermost range containing an offset
      // carries its execution count. A line is covered when that count > 0;
      // lines outside every range are non-coverable.
      const ranges = [];
      for (const fn of script.functions || []) {
        for (const range of fn.ranges || []) ranges.push(range);
      }
      const da = new Map();
      for (let line = 1; line <= lineCount; line += 1) {
        const offset = starts[line - 1];
        let best = null;
        for (const range of ranges) {
          if (range.startOffset <= offset && offset < range.endOffset) {
            if (!best || range.endOffset - range.startOffset < best.endOffset - best.startOffset) best = range;
          }
        }
        if (best) da.set(line, best.count > 0 ? 1 : 0);
      }
      const key = rel.split("\\").join("/");
      const existing = records.get(key);
      if (existing) {
        for (const [line, hit] of da) existing.da.set(line, Math.max(existing.da.get(line) ?? -1, hit));
      } else {
        records.set(key, { rel: key, da });
      }
    }
  }

  const lines = ["TN:"];
  let files = 0;
  let linesTotal = 0;
  let linesCovered = 0;
  for (const record of [...records.values()].sort((a, b) => a.rel.localeCompare(b.rel))) {
    const entries = [...record.da.entries()].sort((a, b) => a[0] - b[0]);
    if (!entries.length) continue;
    files += 1;
    linesTotal += entries.length;
    linesCovered += entries.filter(([, hit]) => hit === 1).length;
    lines.push(`SF:${record.rel}`, ...entries.map(([line, hit]) => `DA:${line},${hit}`), `LF:${entries.length}`, `LH:${entries.filter(([, hit]) => hit === 1).length}`, "end_of_record");
  }
  return { lcov: `${lines.join("\n")}\n`, files, linesCovered, linesTotal };
}
