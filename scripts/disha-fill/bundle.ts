/*
 * One finished batch as one file, for the private bucket (then GitHub puts it in, ./live.ts):
 *   npx tsx scripts/disha-fill/bundle.ts b001                                                          → data/out/b001.json
 *   npx wrangler r2 object put nirdeshona-private/disha-fill/b001.json --remote --file scripts/disha-fill/data/out/b001.json
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DATA = join(__dirname, "data");
const batch = process.argv[2] ?? "";
if (!/^b\d{3}$/.test(batch)) throw new Error("Which batch? (b001)");
const names = [...readdirSync(join(DATA, batch, "write")).filter((f) => f.endsWith(".json")).map((f) => `${batch}/write/${f}`), `${batch}/verdicts.json`, `${batch}/state.json`, "paths.json"];
mkdirSync(join(DATA, "out"), { recursive: true });
writeFileSync(join(DATA, "out", `${batch}.json`), JSON.stringify({ batch, files: Object.fromEntries(names.map((n) => [n, readFileSync(join(DATA, n), "utf8")])) }));
console.log(`${batch}: ${names.length} files`);
