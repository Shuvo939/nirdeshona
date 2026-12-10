/*
 * After `opennextjs-cloudflare build`: write Bengali text in the Worker's server bundle as UTF-8
 * instead of \uXXXX escapes (~1 MB smaller, less to parse at Worker startup). The result is
 * parsed before it replaces the original; if anything looks wrong the original bundle stays.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

import { unescapeBengali } from "../../src/lib/build/unescape";

const file = ".open-next/server-functions/default/handler.mjs";
const src = readFileSync(file, "utf8");
const { code, replaced } = unescapeBengali(src);

const tmp = `${file}.check.mjs`;
writeFileSync(tmp, code);
let ok = true;
try {
  // Syntax check only: `node --check` parses the module without running it.
  execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
} catch (err) {
  ok = false;
  console.warn(`[compact-bundle] result does not parse, keeping the original: ${String((err as { stderr?: Buffer }).stderr ?? err).slice(0, 300)}`);
}
rmSync(tmp, { force: true });

if (ok) writeFileSync(file, code);
const mb = (s: string) => (Buffer.byteLength(s) / 1e6).toFixed(2);
if (ok) console.log(`[compact-bundle] ${replaced} escapes → UTF-8, ${mb(src)} MB → ${mb(code)} MB`);
