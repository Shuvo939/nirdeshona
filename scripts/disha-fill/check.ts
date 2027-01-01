/*
 * The checks in code of one batch: npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/check.ts b001
 * Writes data/<batch>/faults.json (by id) and data/<batch>/blind/<file>: the questions alone, for the second reader.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { readQuestion } from "@/lib/help/same";

import { faults, keysFor } from "./item";
import { batches, browserWith, dirOf, pathsKnown, written } from "./store";

const batch = process.argv[2]!;
/** One writer's files only: nothing is written down, it only tells. */
const writer = process.argv[3];
const own = written(batch).filter((i) => !writer || i.file.startsWith(`${writer}-`));
const before = batches().filter((b) => b < batch).flatMap(written);
const paths = pathsKnown();

async function main() {
  const bad: Record<string, string[]> = {};
  const say = (id: string, why: string) => (bad[id] ??= []).push(why);
  for (const i of own) for (const f of faults(i, paths)) say(i.id, f);

  // The same question twice, in this batch or an earlier one.
  const seen = new Map<string, string>();
  for (const i of [...before, ...own]) {
    const mine = own.includes(i as never);
    for (const k of keysFor(i)) {
      if (k.startsWith("s:")) continue;
      const at = seen.get(`${i.lang} ${k}`);
      if (at && at !== i.id && mine) say(i.id, `asks the same as ${at} (${k.slice(0, 70)})`);
      else if (!at) seen.set(`${i.lang} ${k}`, i.id);
    }
  }
  // Does a reader who asks this, or any of its wordings, get this answer without AI?
  const ask = browserWith([...before, ...own]);
  let asked = 0, reached = 0;
  const missed: string[] = [];
  for (const i of own) {
    const r = await ask(i.q, i.lang);
    if (r?.id !== i.id) say(i.id, `not reached: ${r ? `answered by ${r.source} ${r.id ?? ""} "${r.text.slice(0, 60).replace(/\n/g, " ")}"` : `goes to the server (${readQuestion(i.q, i.lang).kind})`}`);
    for (const a of i.asks) {
      asked++;
      const x = await ask(a, i.lang);
      if (x?.id === i.id) reached++;
      else missed.push(`${i.id}\t${a}\t${x ? `${x.source} ${x.id ?? ""}` : "-"}`);
    }
  }
  console.log(`${batch}: ${own.length} answers, ${Object.keys(bad).length} with faults, other wordings reached ${reached}/${asked}`);
  for (const [id, list] of Object.entries(bad)) console.log(id, "·", list.join(" · "));
  if (writer) return void console.log(`missed wordings:\n${missed.join("\n")}`);
  const dir = dirOf(batch);
  mkdirSync(join(dir, "blind"), { recursive: true });
  writeFileSync(join(dir, "faults.json"), JSON.stringify(bad, null, 1));
  writeFileSync(join(dir, "missed-asks.tsv"), missed.join("\n"));
  for (const f of new Set(own.map((i) => i.file))) writeFileSync(join(dir, "blind", f), JSON.stringify(own.filter((i) => i.file === f).map((i) => ({ id: i.id, chapter: i.ch, q: i.q })), null, 1));
}
void main();
