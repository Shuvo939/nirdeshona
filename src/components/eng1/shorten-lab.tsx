"use client";

import { Bench, label, useBench, type Experiment, type Reading } from "@/components/course-kit/bench";
import { M } from "@/components/course-kit/maths-text";
import { chip, chipRow } from "@/components/ict/labs/shared";
import { DROPS, SHORT_TEXTS, shortened, wordCount } from "@/lib/eng1/lab-texts";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/* The summary lab: touch a sentence to leave it out; the summary beside it grows shorter with every one. Each sentence then says why it stays or goes. */
type S = { text: number; out: number[]; why: boolean };
const bn = (x: number) => formatNumber(x, "bn");
const drops = (i: number) => SHORT_TEXTS[i].lines.flatMap((l, k) => ("drop" in l ? [k] : []));
const EXPERIMENTS: Experiment<S>[] = [
  { title: "কী কী বাদ যায়", ask: "উদাহরণ, কারও মুখের কথা আর একই কথা আবার: এই তিনটি sentence খুঁজে বাদ দাও।", see: "৩, ৫ আর ৭ নম্বর। বাদ দেওয়ার পরও পুরো কথাটি বোঝা যাচ্ছে, তাই ওগুলো মূল কথা নয়।", set: { text: 0, out: [], why: false } },
  { title: "বেশি বাদ দিলে", ask: "প্রথম ও শেষ sentence বাদ দেওয়া আছে। summary পড়ে কি বোঝা যায়, লেখাটি কী নিয়ে?", see: "না। শুরুর sentence বিষয়টি জানায়, শেষেরটি সিদ্ধান্ত। এ দুটি প্রায় সবসময় থাকে।", set: { text: 1, out: [0, 7], why: true } },
  { title: "শুধু বাদ দিলেই শেষ নয়", ask: "বাড়তি sentence বাদ গেছে। ছোট ছোট sentence-গুলো নিজে জোড়া দাও, তারপর নিচের নমুনা দেখো।", see: "**and**, **but**, **where**, **so** দিয়ে জোড়া দিলে শব্দ আরও কমে, পড়তেও ভালো লাগে।", set: { text: 2, out: drops(2), why: true } },
];

export function ShortenLab(props: Partial<S>) {
  const bench = useBench<S>({ text: 0, out: [], why: false, ...props });
  const { s, set } = bench;
  const i = SHORT_TEXTS[s.text] ? s.text : 0;
  const x = SHORT_TEXTS[i];
  const whole = wordCount(x.lines.map((l) => l.t).join(" "));
  const text = shortened(i, s.out);
  const now = wordCount(text);
  const good = x.lines.every((l, k) => ("drop" in l) === s.out.includes(k));
  const reading: Reading = [["রাখা sentence", bn(x.lines.length - s.out.length)], ["Summary-র শব্দ", bn(now)], ["মূল লেখার", `${bn(Math.round((now * 100) / whole))}%`]];
  const meter = <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden><div className={cn("h-full rounded-full transition-[width]", now / whole <= 0.5 ? "bg-go" : "bg-foreground/50")} style={{ width: `${(now * 100) / whole}%` }} /></div>;
  return (
    <Bench lab="shorten" bench={bench} experiments={EXPERIMENTS} reading={reading}>
      <div className="flex flex-col gap-4">
        <div>
          <span className={label}>লেখা</span>
          <div className={chipRow} role="group" aria-label="লেখা">
            {SHORT_TEXTS.map((t, k) => <button key={t.name} type="button" aria-pressed={k === i} onClick={() => set({ text: k, out: [], why: false })} className={chip(k === i)}>{t.name}</button>)}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm text-muted-foreground">যে sentence বাদ দেবে, তাতে চাপ দাও। আবার চাপলে ফিরে আসে।</p>
            {/* On a phone the summary stands below the list: how short it has become stays in sight. */}
            <div className="sticky top-(--header-h) z-10 -mx-1 mb-2 flex items-center gap-3 bg-card px-1 py-2 md:hidden" aria-hidden>
              {meter}
              <span className="shrink-0 text-sm tabular-nums">{bn(now)}/{bn(whole)} শব্দ</span>
            </div>
            <ol className="flex flex-col gap-2">
              {x.lines.map((l, k) => {
                const out = s.out.includes(k);
                const drop = "drop" in l;
                return (
                  <li key={k}>
                    <button
                      type="button"
                      aria-pressed={out}
                      onClick={() => set({ out: out ? s.out.filter((y) => y !== k) : [...s.out, k] })}
                      className={cn("flex w-full gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-[15px] leading-relaxed transition active:scale-[.99]", out ? "border-dashed border-border text-muted-foreground line-through decoration-1" : "border-border bg-muted/40")}
                    >
                      <span className="text-sm tabular-nums text-muted-foreground" aria-hidden>{bn(k + 1)}</span>
                      <span lang="en">{l.t}</span>
                    </button>
                    {s.why && (
                      <p className={cn("mt-1 px-3.5 text-sm", out === drop ? "text-success" : "text-danger")}>
                        <M>{drop ? `${out ? "ঠিক বাদ" : "বাদ যাবে"}: ${DROPS[l.drop]}। ${l.why}` : out ? "এটি মূল কথা, রাখতে হবে।" : "ঠিক, এটি মূল কথা।"}</M>
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="flex flex-col gap-3 md:sticky md:top-20 md:self-start">
            <div className="rounded-2xl border border-border p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h4 className="font-bold">তোমার summary</h4>
                <span className="text-sm tabular-nums text-muted-foreground">{bn(now)}/{bn(whole)} শব্দ</span>
              </div>
              <div className="mt-2 flex">{meter}</div>
              <p lang="en" className="mt-3 text-[15px] leading-relaxed" data-short>{text || "—"}</p>
              <p className="mt-3 text-sm text-muted-foreground">লক্ষ্য: মূল লেখার তিন ভাগের এক ভাগ, অর্থাৎ প্রায় {bn(Math.round(whole / 3))} শব্দ।</p>
            </div>
            <button type="button" aria-pressed={s.why} onClick={() => set({ why: !s.why })} className={`${chip(s.why)} self-start`}>{s.why ? "কারণ লুকাও" : "মিলিয়ে দেখো, কারণসহ"}</button>
            {s.why && good && (
              <div role="status" className="rounded-2xl bg-success-soft px-4 py-3">
                <p className="font-semibold">বাছাই ঠিক হয়েছে। এবার জোড়া দিলে:</p>
                <p lang="en" className="mt-1.5 text-[15px] leading-relaxed">{x.best}</p>
                <p className="mt-1.5 text-sm">{bn(wordCount(x.best))} শব্দ</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Bench>
  );
}
