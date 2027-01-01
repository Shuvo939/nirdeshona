"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { MarksBoard } from "@/components/eng2/marks-board";
import { Check, CircleX } from "@/components/icons";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { cleanMarks, markMarks, sameMarks, stripMarks } from "@/lib/course-kit/marks-text";
import { MARKS_TEXTS } from "@/lib/eng2/readings";
import { MARKS_RULES } from "@/lib/eng2/rules";
import { cn } from "@/lib/utils";

/* The punctuation lab: the learner puts the marks and sees at once what the words now mean, and which mark is still wanting. */
type S = { id: string; text: string };
const textOf = (id: string) => MARKS_TEXTS.find((x) => x.id === id) ?? MARKS_TEXTS[0];
const typed = (id: string, reading: number) => cleanMarks(textOf(id).readings[reading].text);
const EXPERIMENTS: Experiment<S>[] = [
  { title: "একটি কমায় প্রাণ বাঁচে", ask: "এখানে কমা নেই। **eat** ছুঁয়ে একটি কমা বসাও। অর্থ কী হলো?", see: "কমা বসতেই দাদিকে **ডাকা** হলো। কমা ছাড়া দাদি হয়ে যান **খাবার**।", set: { id: "eat", text: typed("eat", 1) } },
  { title: "কে দেরি করেছে?", ask: "এখন রহিম দেরি করেছে। চিহ্ন বদলে এমন করো, যাতে **শিক্ষক** দেরি করেন।", see: "শব্দ একই, ক্রমও একই। Quotation আর কমা বলে দেয় **কে কথা বলছে**।", set: { id: "late", text: typed("late", 0) } },
  { title: "ভাই কয়জন?", ask: "**who lives in Khulna**-র দুই পাশে কমা বসাও, তারপর তুলে নাও। ভাই কয়জন?", see: "কমা দিলে অংশটি **বাড়তি খবর**: ভাই একজন। কমা না দিলে অংশটি **চেনায়**: অনেক ভাইয়ের একজন।", set: { id: "brothers", text: typed("brothers", 1) } },
];

export function MarksLab(props: Partial<S>) {
  const bench = useBench<S>({ id: "eat", text: "", ...props });
  const { s, set } = bench;
  const item = textOf(s.id);
  const raw = stripMarks(item.readings[0].text);
  const text = s.text || raw;
  const hit = item.readings.findIndex((r) => sameMarks(r.text, text));
  // The reading the learner is nearest to tells what is still missing.
  const best = item.readings.map((r) => markMarks(r.text, text)).sort((a, b) => b.points.filter((p) => p.ok).length / b.points.length - b.strays.length / 9 - (a.points.filter((p) => p.ok).length / a.points.length - a.strays.length / 9))[0];
  const missing = best.points.find((p) => !p.ok);
  const reading: Reading = [["লেখা", text], ["অর্থ", hit >= 0 ? item.readings[hit].bn : "—"]];
  return (
    <Bench lab="marks" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>sentence</span>
          <div className={chipRow} role="group" aria-label="Sentence">
            {MARKS_TEXTS.map((x) => <button key={x.id} type="button" lang="en" aria-pressed={x.id === item.id} onClick={() => set({ id: x.id, text: "" })} className={chip(x.id === item.id)}>{x.name}</button>)}
          </div>
        </div>
        <MarksBoard key={item.id} raw={raw} value={text} onChange={(v) => set({ text: v })} locale="bn" />
        <div role="status" className={cn("rounded-2xl px-4 py-3", hit >= 0 ? "bg-success-soft" : "bg-muted")}>
          {hit >= 0 ? (
            <p className="flex gap-2 text-[15px]"><Check className="mt-0.5 size-5 shrink-0 text-success" /><span><b lang="en">{typed(item.id, hit)}</b><br />{item.readings[hit].bn}{item.readings.length > 1 && <span className="mt-1 block text-sm text-muted-foreground">এই শব্দগুলোরই আরেকটি অর্থ হয়। চিহ্ন বদলে সেটি বের করো।</span>}</span></p>
          ) : missing ? (
            <p className="text-[15px]"><b>{MARKS_RULES[missing.kind].name}:</b> {MARKS_RULES[missing.kind].why}</p>
          ) : best.strays[0] ? (
            <p className="flex gap-2 text-[15px]"><CircleX className="mt-0.5 size-5 shrink-0 text-danger" /><span>এটি লাগে না: <b lang="en">{best.strays[0].given}</b></span></p>
          ) : (
            <p className="text-[15px]">শব্দগুলো আগের মতো রাখো, শুধু চিহ্ন বসাও।</p>
          )}
        </div>
      </div>
    </Bench>
  );
}
