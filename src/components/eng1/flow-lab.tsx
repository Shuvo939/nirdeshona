"use client";

import { useState } from "react";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { M } from "@/components/course-kit/maths-text";
import { ArrowDown, X } from "@/components/icons";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { boxed, FLOW_TEXTS, FORMS } from "@/lib/eng1/lab-texts";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/* The flow chart lab: facts are dragged or tapped into the five boxes; a fact in the wrong place, or one built unlike the first box, is caught and explained. */
type S = { text: number; /** The chip in each of the boxes 1 to 5; -1 is empty. */ boxes: number[]; check: boolean };
const NONE = [-1, -1, -1, -1, -1];
const bn = (x: number) => formatNumber(x, "bn");
const EXPERIMENTS: Experiment<S>[] = [
  { title: "তথ্য ঠিক, গঠন ভুল", ask: "২ নম্বর ঘরের তথ্যটি ঠিক জায়গাতেই আছে। তবু লাল কেন?", see: "প্রথম ঘর **Picking** দিয়ে শুরু, আর এটি পুরো sentence। **Spreading them on trays** বসালে সবুজ হয়।", set: { text: 0, boxes: [1, -1, -1, -1, -1], check: true } },
  { title: "কারণ, না ফল?", ask: "প্রশ্নে চাওয়া হয়েছে **effects**। কোন কার্ডটি আসলে কারণের দিকের?", see: "**Busy roads in the city**। passage-এ কথাটি আছে, কিন্তু এটি ফল নয়।", set: { text: 1, boxes: NONE, check: false } },
  { title: "Verb-এর রূপ", ask: "প্রথম ঘর **Sets a clear goal**। বাকি ঘরের verb কেমন হবে?", see: "**Makes**, **Works**, **Learns**, **Takes**, **gives**: সবার শেষে **s**, কারণ subject একজন মানুষ।", set: { text: 2, boxes: NONE, check: false } },
];

export function FlowLab(props: Partial<S>) {
  const bench = useBench<S>({ text: 0, boxes: NONE, check: false, ...props });
  const { s, set } = bench;
  const i = FLOW_TEXTS[s.text] ? s.text : 0;
  const x = FLOW_TEXTS[i];
  const [hand, setHand] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const put = (c: number, box: number) => {
    set({ boxes: s.boxes.map((y, k) => (k === box ? c : y === c ? -1 : y)) });
    setHand(null);
    setOver(null);
  };
  const tap = (c: number) => {
    const free = hand ?? s.boxes.indexOf(-1);
    if (free >= 0) put(c, free);
  };
  const says = s.boxes.map((c, k) => (c < 0 ? null : boxed(i, c, k + 1)));
  const right = says.filter((y) => y === "right").length;
  const reading: Reading = [["ঠিক ঘর", bn(right)], ["গঠন মেলেনি", bn(says.filter((y) => y === "form").length)]];
  const note = (c: number, say: (typeof says)[number]) => (say === "right" ? "ঠিক জায়গা, ঠিক গঠন।" : say === "place" ? "তথ্যটি passage-এ আছে, কিন্তু এই ঘরের নয়। ক্রম আবার দেখো।" : (x.chips[c].why ?? ""));
  return (
    <Bench lab="flow" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>লেখা</span>
          <div className={chipRow} role="group" aria-label="লেখা">
            {FLOW_TEXTS.map((t, k) => <button key={t.name} type="button" aria-pressed={k === i} onClick={() => (set({ text: k, boxes: NONE, check: false }), setHand(null))} className={chip(k === i)}>{t.name}</button>)}
          </div>
        </div>
        <p lang="en" className="rounded-2xl bg-muted/50 px-4 py-3 text-[15px] leading-relaxed">{x.passage}</p>
        <p lang="en" className="font-semibold">{x.ask}</p>
        <div className="grid gap-5 md:grid-cols-2">
          <ol className="flex flex-col items-stretch" aria-label="Flow chart">
            <li className="rounded-2xl border-2 border-foreground/70 px-4 py-2.5">
              <span className="block text-xs text-muted-foreground">১, দেওয়া আছে: {FORMS[x.first.form]}</span>
              <b lang="en">{x.first.t}</b>
            </li>
            {s.boxes.map((c, k) => {
              const say = s.check ? says[k] : null;
              return (
                <li key={k} className="flex flex-col items-stretch">
                  <ArrowDown className="my-1 size-5 self-center text-muted-foreground" aria-hidden />
                  <div
                    onDragOver={(e) => (e.preventDefault(), setOver(k))}
                    onDragLeave={() => setOver(null)}
                    onDrop={(e) => (e.preventDefault(), put(Number(e.dataTransfer.getData("text/plain")), k))}
                    className={cn("flex min-h-13 items-center gap-2 rounded-2xl border-2 transition", c < 0 && "border-dashed", over === k || hand === k ? "border-foreground" : say === "right" ? "border-success" : say ? "border-danger" : "border-border")}
                  >
                    <button type="button" aria-label={`${bn(k + 2)} নম্বর ঘর${c < 0 ? ", খালি" : `: ${x.chips[c].t}`}`} aria-pressed={hand === k} onClick={() => setHand(hand === k ? null : k)} className="flex min-w-0 flex-1 items-baseline gap-2.5 px-4 py-2.5 text-left">
                      <span className="text-sm text-muted-foreground">{bn(k + 2)}</span>
                      {c < 0 ? <span className="text-sm text-muted-foreground">{hand === k ? "এবার একটি কার্ডে চাপ দাও" : "খালি ঘর"}</span> : <b lang="en">{x.chips[c].t}</b>}
                    </button>
                    {c >= 0 && <button type="button" onClick={() => set({ boxes: s.boxes.map((y, j) => (j === k ? -1 : y)) })} aria-label={`${x.chips[c].t} সরাও`} className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="size-4" /></button>}
                  </div>
                  {say && <p className={cn("mt-1 px-2 text-sm", say === "right" ? "text-success" : "text-danger")}><M>{note(c, say)}</M></p>}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-col gap-3 max-md:order-first md:sticky md:top-20 md:self-start">
            <p className="text-sm text-muted-foreground">কার্ডে চাপ দিলে পরের খালি ঘরে বসে। টেনেও বসানো যায়। সব কার্ড লাগবে না।</p>
            <ul className="flex flex-wrap gap-2">
              {x.chips.map((c, k) => {
                const used = s.boxes.includes(k);
                return (
                  <li key={c.t}>
                    <button type="button" lang="en" disabled={used} draggable={!used} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(k))} onClick={() => tap(k)} className="rounded-2xl border border-border bg-card px-3.5 py-2 text-left text-[15px] font-semibold transition hover:border-foreground/40 active:scale-95 disabled:opacity-35">
                      {c.t}
                    </button>
                  </li>
                );
              })}
            </ul>
            <button type="button" aria-pressed={s.check} disabled={!s.check && says.every((y) => y === null)} onClick={() => set({ check: !s.check })} className={`${chip(s.check)} self-start disabled:opacity-40`}>{s.check ? "যাচাই বন্ধ করো" : "মিলিয়ে দেখো"}</button>
            {s.check && right === 5 && <p role="status" className="rounded-2xl bg-success-soft px-4 py-3 font-semibold">পাঁচটি ঘরই ঠিক। বোর্ডে এটিই ৫ × ২ = ১০ নম্বর।</p>}
          </div>
        </div>
      </div>
    </Bench>
  );
}
