/*
 * Puts together what the readers said (data/<batch>/verdict/*.json: [{ id, verdict, why, fix? }]):
 *   npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/settle.ts b001 second|third|again|final
 * second: mends what the second reader could mend from a source, and picks 20 at random and all mended ones for the third.
 * third: one wrong fact among the 20 means the whole batch is read again ("again"); otherwise the batch has passed.
 * final: what was mended in "again" is read by somebody else (final-ask.json); what isn't right now waits for a person, no more mending.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { dirOf, json, verdicts, written } from "./store";
import type { Item } from "./item";

type Said = { id: string; verdict: "right" | "wrong" | "unsure" | "drop"; why?: string; fix?: Partial<Item>; /** Right, but mended: what was false. */ was?: string };
const [batch, step] = [process.argv[2]!, process.argv[3] as "second" | "third" | "again" | "final"];
const dir = dirOf(batch);
const from = join(dir, step === "second" ? "verdict" : step === "third" ? "third" : step);
const said = readdirSync(from).filter((f) => f.endsWith(".json")).flatMap((f) => json<Said[]>(join(from, f)));
const all = written(batch);
const known = verdicts(batch) as Record<string, Said & { mended?: string[] }>;
const stateFile = join(dir, "state.json");
const state = existsSync(stateFile) ? json<Record<string, unknown>>(stateFile) : { model: "claude-opus-5-6" };
const logFile = join(dir, "mended.json");
const log = existsSync(logFile) ? json<object[]>(logFile) : [];

const mended = new Set<string>();
for (const s of said) {
  const i = all.find((x) => x.id === s.id);
  if (!i) { console.log("no such answer:", s.id); continue; }
  if (step !== "final" && s.fix && Object.keys(s.fix).length) {
    log.push({ id: s.id, step, why: s.why ?? s.was, before: Object.fromEntries(Object.keys(s.fix).map((k) => [k, i[k as keyof Item]])), fix: s.fix });
    Object.assign(i, s.fix);
    mended.add(s.id);
  }
  // Mended counts as right; the next reader sees it.
  known[s.id] = { id: s.id, verdict: s.fix && s.verdict !== "drop" && step !== "final" ? "right" : s.verdict, why: s.why };
}
for (const f of new Set(all.map((i) => i.file))) {
  const mine = all.filter((i) => i.file === f).map((i) => Object.fromEntries(Object.entries(i).filter(([k]) => k !== "id" && k !== "file")));
  if (mended.size) writeFileSync(join(dir, "write", f), JSON.stringify(mine, null, 1));
}
const left = all.filter((i) => !known[i.id]);
const count = (v: string) => Object.values(known).filter((k) => k.verdict === v).length;
const false_ = said.filter((s) => s.verdict === "wrong").length;
console.log(`${batch} ${step}: read ${said.length}, wrong ${false_}, mended ${mended.size}, unsure ${said.filter((s) => s.verdict === "unsure").length}; not read ${left.length}. Now right ${count("right")}, pending ${count("wrong") + count("unsure")}`);
state[step] = { read: said.length, wrong: false_, mended: mended.size, unsure: said.filter((s) => s.verdict === "unsure").length };
if (step === "second") {
  // The same 20 whenever it is run: nobody chooses them.
  const rank = (id: string) => createHash("sha256").update(`${batch}${id}`).digest("hex");
  const right = all.filter((i) => known[i.id]?.verdict === "right" && !mended.has(i.id)).sort((a, b) => (rank(a.id) < rank(b.id) ? -1 : 1));
  const picked = [...right.slice(0, 20).map((i) => ({ id: i.id, why: "sample" })), ...[...mended].map((id) => ({ id, why: "mended" }))];
  mkdirSync(join(dir, "third"), { recursive: true });
  writeFileSync(join(dir, "third-ask.json"), JSON.stringify(picked.map((p) => ({ ...p, q: all.find((i) => i.id === p.id)!.q })), null, 1));
  state.passed = false;
} else if (step === "third") {
  const sample = new Set(json<{ id: string; why: string }[]>(join(dir, "third-ask.json")).filter((p) => p.why === "sample").map((p) => p.id));
  const bad = said.filter((s) => s.verdict === "wrong" && sample.has(s.id));
  state.sampleWrong = bad.length;
  state.passed = !bad.length && !left.length;
  console.log(bad.length ? `✗ ${bad.length} wrong among the 20: the whole batch is read again` : left.length ? "✗ some were never read" : "✓ passed");
} else if (step === "again") {
  const ask = [...mended].map((id) => ({ id, q: all.find((i) => i.id === id)!.q }));
  mkdirSync(join(dir, "final"), { recursive: true });
  writeFileSync(join(dir, "final-ask.json"), JSON.stringify(ask, null, 1));
  state.passed = !left.length && !ask.length;
} else {
  const ask = json<{ id: string }[]>(join(dir, "final-ask.json"));
  state.passed = !left.length && ask.every((a) => said.some((s) => s.id === a.id));
  console.log(state.passed ? "✓ passed" : "✗ some were never read");
}
writeFileSync(join(dir, "verdicts.json"), JSON.stringify(known, null, 1));
writeFileSync(logFile, JSON.stringify(log, null, 1));
writeFileSync(stateFile, JSON.stringify(state, null, 1));
