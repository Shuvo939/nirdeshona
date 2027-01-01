/*
 * The same 300 questions before and after (data/exam.json; its writers and the answers' writers never see each other's work):
 *   npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/exam.ts [up to this batch]
 * How many a phone answers without AI, and from where. Whether the answers are right is read by somebody else: data/exam-<batch>.json.
 * Also the sizes: the text of the files, and how long a search takes.
 */
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import type { Lang } from "@/lib/help/agent-core";

import { asShard, batches, browserWith, DATA, json, verdicts, written } from "./store";

const upTo = process.argv[2] ?? "b000";
const all = batches().filter((b) => b <= upTo).flatMap((b) => written(b).filter((i) => verdicts(b)[i.id]?.verdict === "right").map((i) => ({ ...i, id: `${b}/${i.id}` })));
async function main() {
  const exam = json<{ q: string; lang: Lang; part: string }[]>(join(DATA, "exam.json"));
  const ask = browserWith(all);
  const out: object[] = [];
  const by: Record<string, number> = {};
  const ms: number[] = [];
  for (const e of exam) {
    const t = performance.now();
    const r = await ask(e.q, e.lang);
    ms.push(performance.now() - t);
    by[r?.source ?? "no answer"] = (by[r?.source ?? "no answer"] ?? 0) + 1;
    out.push({ ...e, source: r?.source ?? null, id: r?.id ?? null, question: all.find((i) => i.id === r?.id)?.q, text: r?.text.slice(0, 700) });
  }
  ms.sort((a, b) => a - b);
  writeFileSync(join(DATA, `exam-${upTo}.json`), JSON.stringify(out, null, 1));
  const shards = all.map(asShard);
  const text = JSON.stringify(shards);
  console.log({ answers: all.length, exam: exam.length, by, ms50: ms[ms.length >> 1]?.toFixed(1), ms90: ms[Math.floor(ms.length * 0.9)]?.toFixed(1) });
  if (all.length) console.log(`per answer: ${(text.length / all.length).toFixed(0)} characters of text, ${(gzipSync(text).length / all.length).toFixed(0)} bytes gzip`);
}
void main();
