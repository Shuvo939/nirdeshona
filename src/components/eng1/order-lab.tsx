"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { OrderBoard } from "@/components/course-kit/order-board";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { leansOn } from "@/lib/course-kit/order-set";
import { ORDER_TEXTS } from "@/lib/eng1/order-texts";

/* The rearranging lab: a few short texts to put in order, with arrows from each word to the earlier word it leans on. A broken red arrow points the wrong way. */
type S = { text: number; /** The sentences placed, by their place in the text's `print`. */ order: number[]; arrows: boolean };

/** What the board shows for a text: line number → printed place, and back. */
const at = (text: number, lines: number[]) => lines.map((l) => ORDER_TEXTS[text].print.indexOf(l));
const EXPERIMENTS: Experiment<S>[] = [
  { title: "উল্টো তীর", ask: "দুটি sentence উল্টো করে বসানো আছে। তীরটি লাল আর ভাঙা কেন? ওপর-নিচ বদলে দেখো।", see: "**it** আগে, **a wounded kite** পরে ছিল। যার কথা বলা হয়নি তাকে it বলা যায় না, তাই তীর ভেঙে যায়। বদলালে তীর সবুজ হয়।", set: { text: 0, order: at(0, [1, 0]), arrows: true } },
  { title: "Connector কী চায়", ask: "**However** sentence-টি শুরুতে নিয়ে দেখো। তারপর ভালো দিকের দুটি কথার পরে আনো।", see: "However উল্টো কথার আগে একটি ভালো কথা চায়। ভালো কথা দুটি আগে থাকলে তবেই তার তীর জোড়া লাগে।", set: { text: 1, order: at(1, [2, 0, 1]), arrows: true } },
  { title: "তীর ছাড়া চেষ্টা", ask: "তীর বন্ধ করে পাঁচটি sentence সাজাও। শেষে তীর চালু করে মেলাও।", see: "সব তীর সবুজ আর একটানা হলে ক্রম ঠিক। পরীক্ষার হলে এই তীরগুলোই মনে মনে আঁকবে।", set: { text: 3, order: [], arrows: false } },
];

export function OrderLab(props: Partial<S>) {
  const bench = useBench<S>({ text: 0, order: [], arrows: true, ...props });
  const { s, set } = bench;
  const x = ORDER_TEXTS[s.text] ?? ORDER_TEXTS[0];
  const lines = s.order.map((i) => x.print[i]);
  const all = s.order.length === x.lines.length;
  const right = all && lines.every((l, i) => l === i);
  const pulls = s.arrows ? x.lines.flatMap((l, i) => (l.from ? [{ at: x.print.indexOf(i), word: l.clue, to: x.print.indexOf(leansOn(x.lines, i)), toWord: l.from }] : [])) : [];
  const reading: Reading = [["তোমার ক্রম", s.order.length ? s.order.map((i) => String.fromCharCode(97 + i)).join(" ") : "—"], ["ঠিক জোড়া", lines.slice(1).filter((l, i) => l === lines[i] + 1).length]];
  return (
    <Bench lab="order" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>লেখা</span>
          <div className={chipRow} role="group" aria-label="লেখা">
            {ORDER_TEXTS.map((t, i) => <button key={t.name} type="button" aria-pressed={i === s.text} onClick={() => set({ text: i, order: [] })} className={chip(i === s.text)}>{t.name}</button>)}
          </div>
        </div>
        <button type="button" aria-pressed={s.arrows} onClick={() => set({ arrows: !s.arrows })} className={`${chip(s.arrows)} self-start`}>{s.arrows ? "তীর চালু" : "তীর বন্ধ"}</button>
        <OrderBoard sentences={x.print.map((i) => x.lines[i].t)} order={s.order} onChange={(order) => set({ order })} pulls={pulls} locale="bn" />
        {all && <p role="status" className={`rounded-2xl px-4 py-3 font-semibold ${right ? "bg-success-soft" : "bg-warning-soft"}`}>{right ? "ক্রম ঠিক হয়েছে।" : s.arrows ? "এখনো ঠিক হয়নি। যে তীর লাল, সেই sentence-টি নিচে নামাও।" : "এখনো ঠিক হয়নি। তীর চালু করে দেখো কোথায় জোড়া ভাঙছে।"}</p>}
      </div>
    </Bench>
  );
}
