#!/usr/bin/env node
/**
 * Pre-commit guard for src/routes/**.
 *
 * 1. Parses every route file with @babel/parser (TS + JSX) so syntax errors
 *    like the recent `archive.tsx` issue fail fast with a clear message.
 * 2. Runs `tsc --noEmit` across the project to catch missing imports and
 *    other type errors that the parser alone cannot detect.
 *
 * Exits with code 1 on any failure so the commit is aborted.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { parse } from "@babel/parser";

const ROOT = process.cwd();
const ROUTES_DIR = join(ROOT, "src", "routes");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full));
    else if (/\.(tsx?|jsx?)$/.test(name)) out.push(full);
  }
  return out;
}

let failed = false;

console.log("→ Parsing route files…");
const files = walk(ROUTES_DIR).filter((f) => !f.endsWith("routeTree.gen.ts"));
for (const file of files) {
  const source = readFileSync(file, "utf8");
  try {
    parse(source, {
      sourceType: "module",
      plugins: ["typescript", "jsx", "topLevelAwait"],
      errorRecovery: false,
    });
  } catch (err) {
    failed = true;
    const rel = relative(ROOT, file);
    const loc = err.loc ? `:${err.loc.line}:${err.loc.column}` : "";
    console.error(`✗ Syntax error in ${rel}${loc}\n  ${err.message}`);
  }
}
if (!failed) console.log(`  ✓ ${files.length} route files parsed cleanly.`);

console.log("→ Running tsc --noEmit (imports + types)…");
const tsc = spawnSync("bunx", ["tsc", "--noEmit"], {
  stdio: "inherit",
  shell: false,
});
if (tsc.status !== 0) {
  failed = true;
  console.error("✗ tsc reported errors (see above).");
}

if (failed) {
  console.error("\nPre-commit check failed. Commit aborted.");
  process.exit(1);
}
console.log("\n✓ Pre-commit checks passed.");
