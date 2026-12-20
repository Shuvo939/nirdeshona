/*
 * After the OpenNext build: the Next.js server (handler.mjs, ~20 MB) is uploaded as its own module
 * (wrangler.jsonc "rules") and loaded with OpenNext's dynamic import on an isolate's first request,
 * so Cloudflare's startup check doesn't have to compile it (startup ~450 ms → ~50 ms locally).
 *
 * Bundled, wrangler turned each require("fs") into `import x from "fs"`. Unbundled, there is no
 * require, so this step does the same: one default import per built-in the file requires, and a
 * module-level `require` that hands them out. Anything else throws, as it would have before.
 */
import { readFileSync, writeFileSync } from "node:fs";

const file = ".open-next/server-functions/default/handler.mjs";
const src = readFileSync(file, "utf8");
if (src.startsWith("// lazy-handler")) {
  console.log("[lazy-handler] already done");
  process.exit(0);
}
const ids = [...new Set([...src.matchAll(/\brequire\("([^"./][^"]*)"\)/g)].map((m) => m[1]))].sort();
const bad = ids.filter((id) => !/^(node:)?[a-z_]+(\/[a-z_]+)?$/.test(id));
if (bad.length) throw new Error(`[lazy-handler] unexpected require ids: ${bad.join(", ")}`);
const lines = ids.map((id, i) => `import __nd_m${i} from ${JSON.stringify(id)};`);
const table = ids.map((id, i) => `${JSON.stringify(id)}: __nd_m${i}`).join(", ");
const head = `// lazy-handler: built-ins for require() (scripts/cf/lazy-handler.ts)
${lines.join("\n")}
const __nd_builtins = { ${table} };
var require = (id) => {
  if (id in __nd_builtins) return __nd_builtins[id];
  throw new Error('Dynamic require of "' + id + '" is not supported');
};
`;
// Keep a leading import line (OpenNext puts one there) after ours: imports may come in any order.
writeFileSync(file, head + src);
console.log(`[lazy-handler] ${ids.length} built-ins wired for require()`);
