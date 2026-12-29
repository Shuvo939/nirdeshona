/*
 * What the Worker weighs, by part, against scripts/cf/size-budget.json (run after the Cloudflare build, in CI and before a deploy).
 *
 *   size.ts [--write]   red (exit 1) when the server bundle is 10% over its budget, or the whole Worker reaches 55 MiB
 *                       (Cloudflare's limit is 64 MiB). --write makes today's size the new budget: only after a reason is known.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { bundleParts, judgeSize, type Sizes } from "../../src/lib/build/worker-size";

const BUDGET = "scripts/cf/size-budget.json";
const handler = readFileSync(".open-next/server-functions/default/handler.mjs", "utf8");

// The Worker as it is uploaded (minified entry + modules, without source maps); nothing is sent.
const dir = mkdtempSync(join(tmpdir(), "worker-"));
execFileSync("npx", ["wrangler", "deploy", "--dry-run", "--outdir", dir], { stdio: "pipe", shell: process.platform === "win32", maxBuffer: 1 << 28 });
const total = readdirSync(dir, { recursive: true, encoding: "utf8" })
  .filter((f) => !f.endsWith(".map") && !f.endsWith("README.md"))
  .map((f) => statSync(join(dir, f)))
  .reduce((n, s) => n + (s.isFile() ? s.size : 0), 0);

const now: Sizes = { handler: Buffer.byteLength(handler), total, parts: bundleParts(handler) };
if (process.argv.includes("--write")) {
  writeFileSync(BUDGET, JSON.stringify(now, null, 2) + "\n");
  console.log(`[size] budget written: ${BUDGET}`);
}
const { ok, lines } = judgeSize(now, JSON.parse(readFileSync(BUDGET, "utf8")) as Sizes);
console.log(lines.join("\n"));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Worker size\n\n\`\`\`\n${lines.join("\n")}\n\`\`\`\n`);
if (!ok) {
  console.log("::error::The Worker grew too much: see which part above (docs/SCALE_BUILD.md).");
  process.exit(1);
}
