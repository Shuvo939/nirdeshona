/*
 * Tries a Workers AI model on the written samples (src/lib/ai/samples.ts):
 *   npx tsx scripts/ai/task-eval.mts [model] [ids…]
 * Uses the Cloudflare account wrangler is signed in to (a few cents at most). Nothing is stored.
 */
import { mkdirSync, writeFileSync } from "node:fs";

import { getPlatformProxy } from "wrangler";

import { SAMPLES, sampleAsk, sampleResult, verdictOf, type EvalRow } from "../../src/lib/ai/samples";
import { workersInput, workersText } from "../../src/lib/ai/workers";

const model = process.argv[2]?.startsWith("@") ? process.argv[2] : "@cf/openai/gpt-oss-20b";
const only = process.argv.slice(2).filter((x) => !x.startsWith("@"));
mkdirSync(".tmp-local", { recursive: true });
writeFileSync(".tmp-local/ai-wrangler.json", JSON.stringify({ name: "ai-eval", compatibility_date: "2026-11-01", ai: { binding: "AI", remote: true } }));
const { env, dispose } = await getPlatformProxy<{ AI: { run(m: string, i: unknown): Promise<unknown> } }>({ configPath: ".tmp-local/ai-wrangler.json" });

const rows: (EvalRow & { neurons: number })[] = [];
const list = SAMPLES.filter((s) => !only.length || only.includes(s.id));
for (let i = 0; i < list.length; i += 5)
  await Promise.all(
    list.slice(i, i + 5).map(async (s) => {
      const t0 = Date.now();
      try {
        const out = workersText(await env.AI.run(model, workersInput(model, sampleAsk(s))));
        rows.push({ id: s.id, ms: Date.now() - t0, neurons: out.neurons ?? 0, ...sampleResult(s, out.text) });
      } catch (err) {
        rows.push({ id: s.id, ms: Date.now() - t0, neurons: 0, said: "", problem: err instanceof Error ? err.message.slice(0, 200) : String(err) });
      }
    }),
  );
for (const s of list) {
  const r = rows.find((x) => x.id === s.id)!;
  console.log(`${r.problem ? "✗" : "✓"} ${s.id} ${r.ms}ms ${r.neurons.toFixed(1)}n ${r.problem ?? ""}\n   Q ${s.job === "translate" ? s.text : s.q}\n   A ${r.said.replace(/\n+/g, " ⏎ ").slice(0, 420)}`);
}
for (const task of ["support", "translation"]) {
  const part = rows.filter((r) => (r.id[0] === "t") === (task === "translation"));
  if (part.length) console.log(task, verdictOf(part), "neurons each", (part.reduce((n, r) => n + r.neurons, 0) / part.length).toFixed(1));
}
await dispose();
