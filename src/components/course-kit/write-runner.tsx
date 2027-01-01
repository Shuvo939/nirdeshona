"use client";

import { useEffect, useRef, useState } from "react";

import { DataChart } from "@/components/eng1/data-chart";
import { Segments } from "@/components/course-kit/segments";
import { ArrowRight, Check, CircleCheck, CircleHelp, CircleX, Copy, Lightbulb, ListOrdered, Loader2, Pause, PenLine, Play, Plus, Sparkles } from "@/components/icons";
import Link from "@/components/ui/link";
import { handOver } from "@/lib/browser/draft";
import type { LearnerState } from "@/lib/course-kit/learner";
import { packText } from "@/lib/course-kit/marks-text";
import { checkScore, checkWriting, LEVELS3, wordsOf, type Check as Found, type CheckId, type WritePaper, type WriteResult } from "@/lib/course-kit/write";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { cn, href } from "@/lib/utils";

import { useKit } from "./kit-context";
import { useCourseMe } from "./me";

type Said = [ok: string, not: string];
/** The passage or the chart's numbers, for whoever marks the text. */
const aboutText = (p: Pick<WritePaper, "passage" | "chart">) =>
  p.chart ? `${p.chart.title}: ${p.chart.series.map((s) => `${s.name} ${p.chart!.x.map((x, i) => `${x} ${s.values[i]}${p.chart!.unit}`).join(", ")}`).join("; ")}\n` : p.passage ? `${p.passage.join("\n").slice(0, 1400)}\n` : "";
const T = {
  bn: {
    question: "প্রশ্ন", marksN: "{n} নম্বর", wordsN: "{a} থেকে {b} শব্দ", minutesN: "{n} মিনিট",
    steps: ["ধারণা", "সাজানো", "শুরু", "লেখা"],
    ideas: "আগে মাথার কথাগুলো নামাও। ইংরেজি না পারলে বাংলায় লেখো, এক-দুই শব্দই যথেষ্ট।", eg: "যেমন", notes: "তোমার নোট",
    plan: "এই ক্রমে লিখবে। তোমার নোটগুলো পাশে থাকল।",
    openers: "প্রথম বাক্যটি কঠিন লাগে। একটি ধাঁচ বেছে লেখায় বসাও, তারপর ফাঁক নিজে পূরণ করো।", put: "লেখায় বসাও", placed: "বসেছে",
    phrases: "কাজে লাগার বাক্যাংশ", vocab: "শব্দ", here: "এখানে লেখো", count: "{n} শব্দ", need: "আরও {n}", over: "{n} বেশি", good: "মাপ ঠিক",
    start: "সময় শুরু", stop: "থামাও", live: "লিখতে লিখতে যাচাই", liveNote: "এগুলো নিয়ম ধরে দেখা: কাঠামো, দৈর্ঘ্য, বারবার আসা শব্দ আর সাধারণ ভুল। ভাবনা কতটা ভালো, তা নিয়ম দিয়ে বলা যায় না।", more: "আরেকটু লিখলে যাচাই শুরু হবে।",
    hand: "জমা দিয়ে মডেল উত্তর দেখো", handNote: "নিজে লেখার পরেই মডেল খুলবে।", short: "অন্তত {n} শব্দ লেখো, তারপর মডেল খুলবে।",
    net: "জমা দেওয়া গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো, লেখা মুছে যায়নি।", slow: "একটু বেশি দ্রুত হচ্ছে। এক মিনিট পরে আবার চেষ্টা করো, লেখা মুছে যায়নি।",
    result: "{a}/{b}টি যাচাই ঠিক", saved: "ফল তোমার অগ্রগতিতে রাখা হয়েছে", notMarks: "এটি নম্বর নয়, কাঠামো ও শুদ্ধতার যাচাই।",
    model: "নমুনা উত্তর", models: "একই প্রশ্নের তিনটি উত্তর", level: { pass: "পাস", good: "ভালো", top: "A+" }, why: { pass: "কেন শুধু পাস", good: "কী ভালো, কী বাকি", top: "কেন এটি A+" },
    compare: "নিজে মেলাও", self: ["আমার প্রথম বাক্যেই কি বোঝা যায়, কেন লিখছি?", "আমার অন্তত একটি নির্দিষ্ট তথ্য বা উদাহরণ আছে?", "প্রতিটি অনুচ্ছেদে কি একটিই কথা?", "মডেলের কোন বাক্যটি আমি নিজের মতো করে লিখতে পারি?"],
    disha: "দিশার কাছে নম্বর নাও", dishaText: "বিষয়, গঠন, ভাষা আর শুদ্ধতা ধরে নম্বর, আর কীভাবে বাড়বে। ক্রেডিট লাগে, দাম আগে দেখাবে। এটি বোর্ডের অফিসিয়াল নম্বর নয়। খাতায় লিখে থাকলে সেখানে ছবিও দিতে পারো।",
    again: "আবার লেখো", next: "পরের বিষয়", lesson: "পাঠ", copy: "কপি", copied: "কপি হয়েছে", now: "এখন লেখো",
    checks: {
      date: ["তারিখ আছে", "শুরুতে তারিখ নেই, যেমন 12 May 2027"], to: ["প্রাপক আছে", "কাকে লিখছ, তা নেই (letter-এ The Principal, email-এ To:)"], subject: ["Subject আছে", "Subject লাইন নেই, বা খালি"], greeting: ["সম্বোধন ঠিক", "সম্বোধন নেই, বা শেষে কমা নেই: Dear Sir,"],
      body: ["মূল কথা ভাগ করা", "মূল কথা অন্তত দুই অনুচ্ছেদে লেখো"], closing: ["শেষের সম্ভাষণ ঠিক", "শেষে Yours faithfully, বা Best regards, নেই, বা কমা বাদ গেছে"], name: ["নাম আছে", "সবশেষে নাম নেই"], order: ["অংশগুলো ঠিক ক্রমে", "অংশের ক্রম উল্টে গেছে: প্রাপক, Subject, সম্বোধন, লেখা, শেষ"],
      headline: ["শিরোনাম আছে", "প্রথম লাইনে ছোট শিরোনাম দাও, শেষে full stop নয়"], byline: ["প্রতিবেদকের লাইন আছে", "শিরোনামের নিচে A Staff Reporter বা নাম নেই"], facts: ["কবে ঘটেছে, আছে", "প্রথম অনুচ্ছেদে কবে ঘটেছে, তা নেই"], voice: ["নিরপেক্ষ ভাষা", "প্রতিবেদনে I, my নয় (উদ্ধৃতির ভেতরে চলে)"], past: ["অতীত কালে লেখা", "ঘটনা past tense-এ লেখো"],
      one: ["একটিই অনুচ্ছেদ", "Paragraph একটিই হবে, নতুন লাইন নয়"], topic: ["প্রথম বাক্য মাপমতো", "প্রথম বাক্যে মূল ভাবটি বলো, ৫ থেকে ২৮ শব্দে"], links: ["জোড়া দেওয়ার শব্দ আছে", "এই ধরনের লেখায় আরও জোড়া দেওয়ার শব্দ লাগে"], end: ["শেষ কথা আছে", "শেষ বাক্যে পুরো কথাটি গুছিয়ে দাও"], title: ["শিরোনাম আছে", "ওপরে শিরোনাম লেখো"], paras: ["অনুচ্ছেদ যথেষ্ট", "অন্তত চারটি অনুচ্ছেদ: শুরু, দুই বা তিনটি মূল কথা, শেষ"],
      length: ["দৈর্ঘ্য ঠিক", "দৈর্ঘ্য মাপের বাইরে"], repeat: ["শব্দ ঘুরেফিরে আসেনি", "এই শব্দগুলো অনেকবার এসেছে, বদলে দেখো"], long: ["বাক্য পড়া সহজ", "এই বাক্যগুলো লম্বা, ভেঙে দেখো"], starts: ["বাক্যের শুরু নানা রকম", "পরপর তিনটি বাক্য একই শব্দে শুরু"], slips: ["চেনা ভুল পাওয়া যায়নি", "এগুলো ঠিক করো"],
      own: ["নিজের ভাষায় লেখা", "Passage থেকে একটানা আট শব্দ বা বেশি টুকে নেওয়া। নিজের মতো করে বলো"], points: ["মূল কথাগুলো আছে", "এই মূল কথাগুলো পাওয়া যায়নি"], names: ["গল্পের নাম নেই, ভাব আছে", "Theme-এ চরিত্রের নাম লাগে না, people বা we লেখো"],
      chart: ["প্রথম sentence-এ graph কী দেখায় আছে", "প্রথম sentence-এ লেখো graph বা chart-টি কী দেখায় (The graph shows …)"], figures: ["সংখ্যাগুলো graph-এর সঙ্গে মেলে", "অন্তত চারটি সংখ্যা দাও, আর যে সংখ্যা graph-এ নেই সেটি দেখো"], compare: ["তুলনা আছে", "তুলনা করো: higher than, the lowest, while, twice"], talk: ["সংলাপ আছে", "এক-দুই লাইন সংলাপ দিলে গল্প জমে"],
    } as Record<CheckId, Said>,
  },
  en: {
    question: "Question", marksN: "{n} marks", wordsN: "{a} to {b} words", minutesN: "{n} minutes",
    steps: ["Ideas", "Plan", "Begin", "Write"],
    ideas: "First get your thoughts down. A word or two is enough, in Bangla too.", eg: "for example", notes: "Your notes",
    plan: "Write in this order. Your notes are beside it.",
    openers: "The first sentence is the hard one. Choose a pattern, put it in your text and fill the gap yourself.", put: "Put in the text", placed: "Placed",
    phrases: "Useful phrases", vocab: "Words", here: "Write here", count: "{n} words", need: "{n} more", over: "{n} too many", good: "Right length",
    start: "Start the clock", stop: "Pause", live: "Checked as you write", liveNote: "Checked by rules: the form, the length, words that come too often and common slips. Rules cannot say how good your ideas are.", more: "Write a little more and the checks begin.",
    hand: "Hand in and see model answers", handNote: "The models open after your own text.", short: "Write at least {n} words, then the models open.",
    net: "Could not hand it in. Look at your connection and try again; your text is still here.", slow: "That was a little fast. Try again in a minute; your text is still here.",
    result: "{a} of {b} checks right", saved: "Saved in your progress", notMarks: "These are not marks: only the form and correctness were checked.",
    model: "A model answer", models: "Three answers to the same question", level: { pass: "Pass", good: "Good", top: "A+" }, why: { pass: "Why it only passes", good: "What is good, what is missing", top: "Why it is an A+" },
    compare: "Compare yourself", self: ["Does my first sentence say why I am writing?", "Have I one exact fact or example at least?", "Has each paragraph one idea only?", "Which sentence of the model could I write in my own way?"],
    disha: "Let Disha mark it", dishaText: "Marks for content, form, language and correctness, and how to raise them. It takes credits; the price is shown first. Not the board's official marks. If you wrote on paper, you can give a photo there.",
    again: "Write again", next: "Next topic", lesson: "Lesson", copy: "Copy", copied: "Copied", now: "Write now",
    checks: {
      date: ["The date is there", "No date at the top, like 12 May 2027"], to: ["The receiver is there", "It does not say who it is to (The Principal; To: in an e-mail)"], subject: ["There is a subject", "The subject line is missing or empty"], greeting: ["The greeting is right", "No greeting, or no comma after it: Dear Sir,"],
      body: ["The body is in parts", "Write the body in two paragraphs at least"], closing: ["The closing is right", "No Yours faithfully, or Best regards, at the end, or its comma is missing"], name: ["Your name is there", "No name at the end"], order: ["The parts are in order", "The parts are out of order: receiver, subject, greeting, body, closing"],
      headline: ["There is a headline", "Begin with a short headline, no full stop"], byline: ["There is a by-line", "No “A Staff Reporter” or name under the headline"], facts: ["It says when", "The first paragraph does not say when it happened"], voice: ["Neutral voice", "No I or my in a report (a quotation may have them)"], past: ["Told in the past", "Tell what happened in the past tense"],
      one: ["One paragraph", "A paragraph is one block, without new lines"], topic: ["The first sentence fits", "Say the main idea first, in 5 to 28 words"], links: ["The sentences are linked", "This sort of text needs more linking words"], end: ["It has an end", "Round it off in the last sentence"], title: ["There is a title", "Write a title at the top"], paras: ["Enough paragraphs", "At least four: beginning, two or three main points, end"],
      length: ["Right length", "The length is outside the range"], repeat: ["No word comes too often", "These words come very often; try others"], long: ["Sentences are easy to read", "These sentences are long; try to divide them"], starts: ["Sentences begin in different ways", "Three sentences in a row begin with the same word"], slips: ["No common slips found", "Put these right"],
      own: ["In your own words", "Eight words or more in a row are taken from the passage; say it your own way"], points: ["The main points are there", "These main points were not found"], names: ["No names of the story", "A theme needs no names of the characters: write people or we"],
      chart: ["The first sentence says what the graph shows", "Say in the first sentence what the graph or chart shows"], figures: ["The numbers match the graph", "Give at least four numbers, and look again at any that is not in the graph"], compare: ["There are comparisons", "Compare: higher than, the lowest, while, twice"], talk: ["There is dialogue", "A line or two of dialogue brings a story to life"],
    } as Record<CheckId, Said>,
  },
};

function Checks({ list, t, n, rules, lessons }: { list: Found[]; t: (typeof T)["bn"]; n: (x: number) => string; rules: Partial<Record<CheckId, string>>; lessons: string }) {
  return (
    <ul>
      {list.map((c) => (
        <li key={c.id} className="flex gap-3 border-t border-border py-2.5 text-[15px] leading-snug first:border-t-0">
          {c.ok ? <CircleCheck className="size-5 shrink-0 text-success" /> : c.ok === null ? <CircleHelp className="size-5 shrink-0 text-muted-foreground" /> : <CircleX className="size-5 shrink-0 text-danger" />}
          <div className="min-w-0 flex-1">
            <p>
              {t.checks[c.id][c.ok ? 0 : 1]}
              {c.id === "length" && c.n !== undefined && ` (${t.count.replace("{n}", n(c.n))})`}
            </p>
            {!c.ok && !!c.at?.length && c.id !== "links" && c.id !== "closing" && <p lang="en" className="mt-0.5 break-words text-sm text-muted-foreground">{c.at.join(", ")}</p>}
          </div>
          {!c.ok && rules[c.id] && <Link href={`${lessons}/${rules[c.id]}`} className="shrink-0 self-start text-sm font-semibold underline underline-offset-4">{t.lesson}</Link>}
        </li>
      ))}
    </ul>
  );
}

/** The same list for a text handed in elsewhere (the exam hall): what isn't right, or nothing. */
export function WriteChecks({ checks, rules, lessons, locale }: { checks: Found[]; rules: Partial<Record<CheckId, string>>; lessons: string; locale: Locale }) {
  return <Checks list={checks.filter((c) => !c.ok)} t={T[locale] as (typeof T)["bn"]} n={(x) => formatNumber(x, locale)} rules={rules} lessons={lessons} />;
}

/** Three answers to the same question, and why each is where it is. */
export function WriteModelsView({ models, locale }: { models: WriteResult["models"]; locale: Locale }) {
  const t = T[locale];
  const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
  // Some topics have one model answer, most have three.
  const levels = LEVELS3.filter((k) => models[k]);
  if (!levels.length) return null;
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{levels.length > 1 ? t.models : t.model}</h2>
      <Segments
        label={t.models}
        items={levels.map((k) => ({
          id: k,
          label: t.level[k],
          panel: (
            <div className="grid gap-4">
              <p lang="en" className={cn(card, "whitespace-pre-line text-[17px] leading-relaxed")}>{models[k]!.text}</p>
              <div className={card}>
                <h3 className="font-bold">{t.why[k]}</h3>
                <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-relaxed">{models[k]!.why.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
          ),
        }))}
      />
    </section>
  );
}

/** What the question is about, as printed: its passage or its chart. */
export function WriteAbout({ paper: p }: { paper: Pick<WritePaper, "passage" | "chart"> }) {
  if (p.chart) return <div className="mt-3"><DataChart {...p.chart} /></div>;
  if (!p.passage) return null;
  return <div lang="en" className="mt-3 flex flex-col gap-2 rounded-2xl border border-border px-4 py-3 text-[16px] leading-relaxed">{p.passage.map((x) => <p key={x} className="whitespace-pre-line">{x}</p>)}</div>;
}

/** To Disha, with the question and the text: marks as an estimate, for credits (the price is shown there first). */
export function WriteDisha({ paper: p, text, marks, locale }: { paper: Pick<WritePaper, "ask" | "words" | "passage" | "chart">; text: string; marks: number; locale: Locale }) {
  const t = T[locale];
  return (
    <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <h2 className="flex items-center gap-2 font-bold"><Sparkles className="size-5" /> {t.disha}</h2>
      <p className="mt-1 text-[15px] leading-relaxed">{t.dishaText}</p>
      <Link href={href(locale, "/study/writing")} onClick={() => handOver("writing", { text, title: `${p.ask}\n${aboutText(p)}(Mark content, form, language and accuracy. ${p.words[0]} to ${p.words[1]} words.)`, marks })} className="mt-3 inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-border px-5 text-sm font-semibold transition active:scale-95">{t.disha} <ArrowRight className="size-4" /></Link>
    </section>
  );
}

/**
 * The writing studio for one topic: ideas, plan, first sentence, then the text itself, checked by rules while it grows
 * (lib/course-kit/write.ts). Nothing is written for the learner. Three model answers come from the server after the text is handed in.
 */
export function WriteRunner({ slug, paper: p, marks, rules, lessons, base, next, locale }: { slug: string; paper: WritePaper; marks: number; rules: Partial<Record<CheckId, string>>; lessons: string; base: string; next: string | null; locale: Locale }) {
  const t = T[locale] as (typeof T)["bn"];
  const kit = useKit();
  const { take } = useCourseMe();
  const draft = `${kit.store}.write.${slug}`;
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [res, setRes] = useState<(WriteResult & { saved: boolean; me?: LearnerState | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [left, setLeft] = useState(p.minutes * 60);
  const [on, setOn] = useState(false);
  const [done, setDone] = useState("");
  const top = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const n = (x: number) => formatNumber(x, locale);

  // Text and notes stay on this device when the page is left.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(draft) ?? "null") as { text?: unknown; notes?: unknown } | null;
      if (had) queueMicrotask(() => (setText(typeof had.text === "string" ? had.text : ""), setNotes(Array.isArray(had.notes) ? had.notes.map(String) : [])));
    } catch {}
  }, [draft]);
  const keep = (x: { text?: string; notes?: string[] }) => {
    if (x.text !== undefined) setText(x.text);
    if (x.notes) setNotes(x.notes);
    setErr(null);
    try {
      localStorage.setItem(draft, JSON.stringify({ text, notes, ...x }));
    } catch {}
  };
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => setLeft((s) => s - 1), 1000);
    return () => window.clearInterval(id);
  }, [on]);

  const checks = checkWriting(p, text);
  const count = checks.find((c) => c.id === "length")?.n ?? wordsOf(text).length;
  const [low, high] = p.words;
  const least = Math.round(low / 2);
  const put = (s: string) => {
    const el = area.current;
    const at = el ? el.selectionEnd : text.length;
    const before = text.slice(0, at);
    keep({ text: `${before}${!before || /\s$/.test(before) ? "" : " "}${s}${text.slice(at)}` });
    setDone(s);
    window.setTimeout(() => setDone(""), 1500);
  };
  const hand = async () => {
    if (busy) return;
    if (count < least) return setErr(t.short.replace("{n}", n(least)));
    setBusy(true);
    setErr(null);
    const r = await fetch(`${kit.api}/sets`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: slug, given: packText(text.slice(0, 4800)) }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as (WriteResult & { saved: boolean; me?: LearnerState | null }) | null) : null;
    setBusy(false);
    if (!j) return setErr(r?.status === 429 ? t.slow : r?.status === 402 ? ICT_PRO[locale].setTitle : r?.status === 403 ? ICT_PRO[locale].enrol.tool : r?.status === 503 ? ICT_PRO[locale].later : t.net);
    setRes(j);
    setOn(false);
    if (j.saved) take(j.me);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95";
  const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
  const clock = `${left < 0 ? "-" : ""}${n(Math.floor(Math.abs(left) / 60))}:${locale === "bn" ? n(Math.abs(left) % 60).padStart(2, "০") : String(Math.abs(left) % 60).padStart(2, "0")}`;

  const question = (
    <section className={card}>
      <p className="text-sm text-muted-foreground">{t.question}</p>
      <p lang="en" className="mt-1 text-[17px] font-semibold leading-relaxed">{p.ask}</p>
      <WriteAbout paper={p} />
      <p className="mt-3 flex flex-wrap gap-1.5 text-sm">
        {[t.marksN.replace("{n}", n(marks)), t.wordsN.replace("{a}", n(low)).replace("{b}", n(high)), t.minutesN.replace("{n}", n(p.minutes))].map((x) => <span key={x} className="rounded-full bg-muted px-3 py-1 font-semibold">{x}</span>)}
      </p>
    </section>
  );

  if (res) {
    const { right, total } = checkScore(res.checks);
    return (
      <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
        {question}
        <section className={card} role="status">
          <p className="text-lg font-bold">{t.result.replace("{a}", n(right)).replace("{b}", n(total))}</p>
          <p className="mb-2 text-sm text-muted-foreground">{t.notMarks} {res.saved && t.saved}</p>
          <Checks list={res.checks.filter((c) => !c.ok)} t={t} n={n} rules={rules} lessons={lessons} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setRes(null)} className={cn(btn, "bg-muted")}><PenLine className="size-4" /> {t.again}</button>
            {next && <Link href={`${base}/tests/${next}`} className={cn(btn, "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></Link>}
          </div>
        </section>
        <WriteDisha paper={p} text={text} marks={marks} locale={locale} />
        <WriteModelsView models={res.models} locale={locale} />
        <section className={card}>
          <h2 className="font-bold">{t.compare}</h2>
          <ul className="mt-2 flex flex-col gap-1">{t.self.map((x) => <li key={x}><label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 shrink-0 accent-current" /> {x}</label></li>)}</ul>
        </section>
      </div>
    );
  }

  const phraseChips = (list: string[]) => (
    <ul className="flex flex-wrap gap-2" lang="en">
      {list.map((x) => (
        <li key={x}><button type="button" onClick={() => put(x)} aria-label={`${t.put}: ${x}`} className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-left text-sm font-semibold transition active:scale-95", done === x && "bg-success-soft text-success")}>{done === x ? <Check className="size-4 shrink-0" /> : <Plus className="size-4 shrink-0" />} {x}</button></li>
      ))}
    </ul>
  );
  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
      {question}
      <Segments
        label={t.steps[3]}
        items={[
          {
            id: "ideas",
            label: t.steps[0],
            panel: (
              <section className={card}>
                <p className="flex gap-2 text-[15px]"><Lightbulb className="mt-0.5 size-5 shrink-0" /> {t.ideas}</p>
                <ol className="mt-3 flex flex-col gap-4">
                  {p.ideas.map((x, i) => (
                    <li key={x.q}>
                      <label className="block">
                        <span className="font-semibold">{x.q}</span>
                        <span className="block text-sm text-muted-foreground">{t.eg}: <span lang="en">{x.eg}</span></span>
                        <input value={notes[i] ?? ""} onChange={(e) => keep({ notes: p.ideas.map((_, j) => (j === i ? e.target.value : (notes[j] ?? ""))) })} maxLength={200} className="mt-1.5 h-11 w-full rounded-2xl border border-border bg-muted/40 px-3 outline-none focus:border-foreground/40" />
                      </label>
                    </li>
                  ))}
                </ol>
              </section>
            ),
          },
          {
            id: "plan",
            label: t.steps[1],
            panel: (
              <section className={card}>
                <p className="flex gap-2 text-[15px]"><ListOrdered className="mt-0.5 size-5 shrink-0" /> {t.plan}</p>
                <ol className="mt-3">
                  {p.plan.map((x, i) => (
                    <li key={x.part} className="flex gap-3 border-t border-border py-2.5 first:border-t-0">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">{n(i + 1)}</span>
                      <p className="text-[15px] leading-snug"><b>{x.part}</b><span className="block text-muted-foreground">{x.say}</span></p>
                    </li>
                  ))}
                </ol>
                {notes.some((x) => x.trim()) && <div className="mt-2 rounded-2xl bg-muted px-4 py-3 text-[15px]"><b>{t.notes}</b><ul className="mt-1 list-disc pl-5">{notes.filter((x) => x.trim()).map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
              </section>
            ),
          },
          {
            id: "begin",
            label: t.steps[2],
            panel: (
              <section className={card}>
                <p className="text-[15px]">{t.openers}</p>
                <ul className="mt-3 flex flex-col gap-2">
                  {p.openers.map((x) => (
                    <li key={x} className="flex flex-wrap items-center gap-2 rounded-2xl border border-border px-4 py-3">
                      <span lang="en" className="min-w-0 flex-1 basis-60 text-[16px] font-semibold leading-snug">{x}</span>
                      <button type="button" onClick={() => put(x)} className={cn(btn, "h-10 bg-muted px-4", done === x && "bg-success-soft text-success")}>{done === x ? t.placed : t.put}</button>
                    </li>
                  ))}
                </ul>
              </section>
            ),
          },
          {
            id: "write",
            label: t.steps[3],
            panel: (
              <div className="grid gap-5">
                <section className={card}>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="mr-auto text-sm" aria-live="polite">
                      <b className="tabular-nums">{t.count.replace("{n}", n(count))}</b>{" "}
                      <span className={cn("text-muted-foreground", count >= low && count <= high * 1.15 && "text-success")}>{count < low ? t.need.replace("{n}", n(low - count)) : count > high * 1.15 ? t.over.replace("{n}", n(count - high)) : t.good}</span>
                    </p>
                    <button type="button" onClick={() => setOn(!on)} aria-label={on ? t.stop : t.start} title={on ? t.stop : t.start} className={cn(btn, "h-10 bg-muted px-4 tabular-nums", left < 0 && "text-danger")}>{on ? <Pause className="size-4" /> : <Play className="size-4" />} {clock}</button>
                  </div>
                  <textarea ref={area} lang="en" value={text} onChange={(e) => keep({ text: e.target.value })} rows={14} maxLength={4800} aria-label={t.here} placeholder={t.here} spellCheck={false} autoCorrect="off" className="block w-full resize-y rounded-2xl border border-border bg-muted/40 px-4 py-3 text-[17px] leading-relaxed outline-none transition focus:border-foreground/40" />
                  {err && <p className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm" role="alert">{err}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" disabled={busy} onClick={() => void hand()} className={cn(btn, "bg-go text-white disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.hand}</button>
                    <button type="button" disabled={!text} onClick={() => void navigator.clipboard?.writeText(text).then(() => setDone("copy"), () => {})} className={cn(btn, "bg-muted disabled:opacity-50")}><Copy className="size-4" /> {done === "copy" ? t.copied : t.copy}</button>
                    <span className="text-sm text-muted-foreground">{t.handNote}</span>
                  </div>
                </section>
                <section className={card}>
                  <h2 className="mb-2 font-bold">{t.phrases}</h2>
                  {phraseChips(p.phrases)}
                  <h2 className="mb-1 mt-4 font-bold">{t.vocab}</h2>
                  <ul className="grid gap-x-6 sm:grid-cols-2">{p.vocab.map(([w, bn]) => <li key={w} className="flex justify-between gap-3 border-t border-border py-2 text-[15px]"><b lang="en">{w}</b><span className="text-right text-muted-foreground">{bn}</span></li>)}</ul>
                </section>
                <section className={card}>
                  <h2 className="font-bold">{t.live}</h2>
                  <p className="mb-2 text-sm text-muted-foreground">{t.liveNote}</p>
                  {checks.length ? <Checks list={[...checks].sort((a, b) => Number(!!a.ok) - Number(!!b.ok))} t={t} n={n} rules={rules} lessons={lessons} /> : <p className="text-[15px]">{t.more}</p>}
                </section>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
