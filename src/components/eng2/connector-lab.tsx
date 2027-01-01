"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { joined, JOINERS, LINKS, PAIRS, suits } from "@/lib/eng2/joins";
import { cn } from "@/lib/utils";

/* The connector lab: two sentences and a connector between them. It says what the connector means and whether these two stand so (lib/eng2/joins.ts). */
type S = { n: number; w: string };
const EXPERIMENTS: Experiment<S>[] = [
  { title: "একই কথা, দুই পথ", ask: "প্রথম জোড়ায় **therefore** বসাও, তারপর **because**। connector-টি কোথায় গেল?", see: "**therefore** দাঁড়ায় ফলের আগে, **because** কারণের আগে। মানে একই।", set: { n: 0, w: "therefore" } },
  { title: "but আর though একসঙ্গে নয়", ask: "Mitu-র জোড়ায় **though** বসাও, তারপর **but**। দুটি কি একসঙ্গে লাগে?", see: "না। **একটি connector-ই যথেষ্ট।** Though she was ill, but … লেখা ভুল।", set: { n: 1, w: "though" } },
  { title: "ভুল connector কী করে", ask: "ছাতার জোড়ায় **therefore** বসাও। মানে কী দাঁড়াল?", see: "ছাতা নিলে ভিজে যাবে! connector বদলালে **মানে বদলে যায়**। এখানে লাগবে otherwise।", set: { n: 5, w: "therefore" } },
];

export function ConnectorLab(props: Partial<S>) {
  const bench = useBench<S>({ n: 0, w: "", ...props });
  const { s, set } = bench;
  const p = PAIRS[s.n] ?? PAIRS[0];
  const j = JOINERS.find((x) => x.w === s.w);
  const ok = j && suits(p, j.w);
  const text = j ? joined(p, j.w) : "";
  const reading: Reading = [["Sentence", text || "—"], ["কাজ", j ? LINKS[j.link].name : "—"]];
  // The connector in the joined sentence is set in bold.
  const at = j ? text.search(new RegExp(`\\b${j.w}\\b`, "i")) : -1;
  return (
    <Bench lab="connector" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>দুটি sentence</span>
          <div className={chipRow} role="group" aria-label="দুটি sentence">
            {PAIRS.map((x, i) => <button key={x.a} type="button" lang="en" aria-pressed={i === s.n} onClick={() => set({ n: i, w: "" })} className={chip(i === s.n)}>{x.a.split(" ").slice(0, 4).join(" ")}…</button>)}
          </div>
        </div>
        <div className="grid items-center gap-2 text-center sm:grid-cols-[1fr_auto_1fr]">
          <p lang="en" className="rounded-2xl border border-border px-3 py-3 font-semibold">{p.a[0].toUpperCase() + p.a.slice(1)}.</p>
          <p className={cn("mx-auto min-w-28 rounded-full px-4 py-2 font-bold", !j ? "border-2 border-dashed border-border text-muted-foreground" : ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger")} lang="en">{s.w || "?"}</p>
          <p lang="en" className="rounded-2xl border border-border px-3 py-3 font-semibold">{p.b[0].toUpperCase() + p.b.slice(1)}.</p>
        </div>
        <p className="text-center text-sm text-muted-foreground">{p.bn}</p>
        <div>
          <span className={label}>connector বেছে নাও</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="connector">
            {JOINERS.map((x) => <button key={x.w} type="button" lang="en" aria-pressed={x.w === s.w} onClick={() => set({ w: x.w })} className={chip(x.w === s.w)}>{x.w}</button>)}
          </div>
        </div>
        {j && (
          <div role="status" className={cn("rounded-2xl px-4 py-3", ok ? "bg-success-soft" : "bg-danger-soft")}>
            <p className="text-lg font-semibold leading-snug" lang="en">{text.slice(0, at)}<b className="underline decoration-2 underline-offset-4">{text.slice(at, at + j.w.length)}</b>{text.slice(at + j.w.length)}</p>
            <p className="mt-1.5 text-[15px]"><b lang="en">{j.w}</b> বলছে: {LINKS[j.link].says} {ok ? "এখানে সেটিই ঠিক।" : <>কিন্তু এখানে সম্পর্কটি <b>{LINKS[p.link].name}</b>।</>}</p>
          </div>
        )}
      </div>
    </Bench>
  );
}
