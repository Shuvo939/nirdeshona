"use client";

import { Fragment, useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useCourseMe } from "@/components/course-kit/me";
import { SentenceDiff } from "@/components/course-kit/sentence-diff";
import { ArrowRight, Check, CircleCheck, CircleHelp, CircleX, Loader2, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import { normSentence } from "@/lib/course-kit/sentence";
import { MarksBoard, MarksResult } from "@/components/eng2/marks-board";
import type { LearnerState } from "@/lib/course-kit/learner";
import { packText } from "@/lib/course-kit/marks-text";
import { PronounHunt } from "@/components/eng2/pronoun-hunt";
import { pack } from "@/lib/eng2/pronouns";
import { phraseHalves, type BoxPhrase } from "@/lib/eng2/phrases";
import { RULES } from "@/lib/eng2/rules";
import type { SetResult } from "@/lib/eng2/marking";
import type { OpenSet } from "@/lib/eng2/set-text";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

// The cue of a sentence to rewrite is "sentence → what to do" (lib/eng2/set-text.ts).
const cut = (cue: string) => cue.split(" → ");

/** Up to three other right sentences beside the one shown. */
const others = (g: SetResult["gaps"][number]) => {
  const seen = new Set([normSentence(g.right ? g.given : (g.near ?? g.answers[0]))]);
  return g.answers.filter((x) => !seen.has(normSentence(x)) && !!seen.add(normSentence(x))).slice(0, 3);
};

const T = {
  bn: {
    how: { punctuation: "কোনো চিহ্ন বা বড় হাতের অক্ষর নেই। শব্দ ছুঁয়ে চিহ্ন বসাও, অথবা পুরোটা লিখে বসাও। আগে পুরো অনুচ্ছেদ একবার পড়ে দেখো, কে কথা বলছে।", synonyms: "দাগানো প্রতিটি শব্দের নিচে synonym (একই অর্থ) বা antonym (উল্টো অর্থ) লেখো, যেটি চাওয়া হয়েছে।", connectors: "প্রতিটি ফাঁকে একটি মানানসই connector লেখো। আগের ও পরের কথা দুটিই পড়ো। একই কাজের যেকোনো connector ঠিক ধরা হবে।", modifiers: "প্রতিটি ফাঁকে বন্ধনীতে যে ধরনের শব্দ বা অংশ চাওয়া হয়েছে, নিজের মতো করে সেটি লেখো। একই জায়গায় অনেক উত্তর ঠিক হতে পারে।", verbs: "প্রতিটি ফাঁকে বন্ধনীর verb-টি ঠিক রূপে লেখো। দরকার হলে was, has বা to-ও লিখবে।", articles: "প্রতিটি ফাঁকে a, an বা the বেছে নাও। কিছু না বসলে × দাও।", prepositions: "প্রতিটি ফাঁকে একটি উপযুক্ত preposition লেখো। আগের আর পরের শব্দ দুটিই দেখো।", phrases: "বাক্সের প্রতিটি শব্দ বা বাক্যাংশ একবার করে বসবে। দরকারে রূপ বদলাও (have to, has to)। যেটির মাঝে … আছে, তার বাকি অংশ পরের ফাঁকে নিজেই বসবে।", complete: "বাকি অংশ নিজের ভাষায় লেখো। প্রতিটি উত্তরের গঠন মেলানো হবে। অর্থ ঠিক হলো কি না, নমুনার সাথে নিজে মিলিয়ে নিও।", change: "দাগ দেওয়া বাক্যগুলো বন্ধনীর নির্দেশমতো বদলে নিচে পুরো বাক্য লেখো। অর্থ একই থাকবে। কমা, বড় হাতের অক্ষর বা short form-এ নম্বর কাটে না।", narration: "প্রতিটি কথা indirect (বা যেখানে বলা আছে, direct) speech-এ বদলে নিচে লেখো। পরীক্ষার খাতায় সব মিলিয়ে এক অনুচ্ছেদে লিখবে।", pronouns: "এই লেখায় ৫টি pronoun ভুল বা অস্পষ্ট। যেটি ভুল মনে হয় সেটিতে চাপ দাও, তারপর ঘরে ঠিক শব্দটি লেখো। আবার চাপ দিলে আগের মতো হবে।" } as Record<string, string>,
    box: "বাক্স",
    sample: "নমুনা",
    other: "ঠিক উত্তর একাধিকভাবে লেখা যায়। আমাদের তালিকায় নেই কিন্তু তোমার মতে ঠিক, এমন হলে শিক্ষককে দেখাও।",
    write: "পুরো বাক্যটি লেখো",
    notListed: "এটি আমাদের শব্দভাণ্ডারে নেই, তাই নম্বর ধরা হয়নি। বানান দেখো, আর অভিধান বা শিক্ষকের কাছে মিলিয়ে নাও।",
    kindOk: "ধরনটি ঠিক আছে, কিন্তু আমাদের তালিকায় নেই, তাই নম্বর ধরা হয়নি। বাক্যের অর্থ মানায় কি না, নমুনার সাথে মিলিয়ে দেখো।",
    unsureN: "{n}টি উত্তর আমরা নিশ্চিত করে বলতে পারিনি, সেগুলো নম্বরে ধরা হয়নি। নিচে নিজে মিলিয়ে নাও।",
    unsure: "এর একটি শব্দ আমরা চিনি না, তাই নম্বর ধরা হয়নি। নমুনার সাথে নিজে মিলিয়ে দেখো।",
    gap: "ফাঁক {n}",
    pick: "বেছে নাও",
    filled: "{n}/{t} লেখা হয়েছে",
    check: "উত্তর মেলাও",
    empty: "অন্তত একটি ফাঁক লেখো",
    net: "মেলানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো, লেখা মুছে যায়নি।",
    slow: "একটু বেশি দ্রুত হচ্ছে। এক মিনিট পরে আবার চেষ্টা করো, লেখা মুছে যায়নি।",
    got: "পেয়েছ",
    saved: "ফল তোমার অগ্রগতিতে রাখা হয়েছে",
    login: "লগইন করলে ফল রাখা যায়",
    weak: "যে নিয়মগুলো আবার দেখবে",
    times: "{n}টি ভুল",
    each: "প্রতিটি উত্তর কেন",
    yours: "তুমি লিখেছ",
    none: "কিছু লেখোনি",
    missed: "এটি চোখ এড়িয়ে গেছে",
    marksEach: "যেখানে ভুল হয়েছে",
    marksMade: "{n}টি চিহ্ন ও বড় হাতের অক্ষর লাগে, পেরেছ {a}টি। ভাগ করে {m} নম্বরের মধ্যে আনা হয়েছে; বোর্ডের পরীক্ষক নিজের মতো গুনতে পারেন।",
    marksStray: "এগুলো লাগত না:",
    lost: "অনুচ্ছেদের {n}টি শব্দ বাদ গেছে বা বদলে গেছে। শুধু চিহ্ন বসাতে হয়, শব্দ বদলাতে নয়।",
    stray: "এগুলো ঠিকই ছিল, বদলানোর দরকার ছিল না:",
    right: "ঠিক উত্তর",
    or: "বা",
    signal: "সংকেত",
    form: "তুমি লিখেছ {a}, দরকার ছিল {b}।",
    spell: "রূপটি এই verb-এর নয়, বানান দেখো।",
    lesson: "পাঠ খোলো",
    again: "আবার দাও",
    next: "পরের সেট",
    full: "সব ঠিক, দারুণ!",
  },
  en: {
    how: { punctuation: "There are no marks and no capitals. Touch a word to give it its marks, or type over the text. Read it through first and see who is speaking.", synonyms: "Under the passage write a synonym (same meaning) or an antonym (opposite) of each marked word, as asked.", connectors: "Write one suitable connector in each gap. Read what comes before and after it. Any connector that does the same work is right.", modifiers: "In each gap write a word or phrase of the kind asked for in brackets. More than one answer can be right.", verbs: "Write the verb in brackets in its right form. Add was, has or to where it is needed.", articles: "Choose a, an or the for each gap, or × where nothing is needed.", prepositions: "Write one suitable preposition in each gap. Look at the word before it and the word after it.", phrases: "Each word or phrase in the box is used once. Where it has … in the middle, the rest goes into the next blank by itself.", complete: "Write the rest in your own words. The grammar of each answer is checked; compare the meaning with the samples yourself.", change: "Rewrite each underlined sentence as the note in brackets says, keeping its meaning. Capitals, commas and short forms do not matter here.", narration: "Change each speech into indirect speech (or direct, where asked) and write it below. In the exam you join them in one paragraph.", pronouns: "Five pronouns in this text are wrong or unclear. Touch one that you think is wrong and write what should stand there. Touch it again to put it back." } as Record<string, string>,
    box: "Box",
    sample: "Samples",
    other: "There can be more than one right way. If yours is not in our list but you think it is right, show it to your teacher.",
    write: "Write the whole sentence",
    notListed: "It is not in our store of words, so it was not counted. Check the spelling, then a dictionary or your teacher.",
    kindOk: "It is the right kind, but it is not in our list, so it was not counted. See whether it suits the meaning, beside the samples.",
    unsureN: "{n} of your answers we could not be sure of, so they were not counted. Compare them below.",
    unsure: "It has a word we do not know, so it was not counted. Compare it with the samples yourself.",
    gap: "Gap {n}",
    pick: "Choose",
    filled: "{n}/{t} filled in",
    check: "Check answers",
    empty: "Fill in at least one gap",
    net: "Could not check. Look at your connection and try again; your answers are still here.",
    slow: "That was a little fast. Try again in a minute; your answers are still here.",
    got: "You got",
    saved: "Saved in your progress",
    login: "Log in to keep your results",
    weak: "Rules to look at again",
    times: "{n} wrong",
    each: "Why each answer",
    yours: "You wrote",
    none: "Left empty",
    missed: "You missed this one",
    marksEach: "Where it went wrong",
    marksMade: "{n} marks and capitals were needed, you had {a}. They are brought to {m} marks; an examiner may count in another way.",
    marksStray: "Not needed:",
    lost: "{n} words of the passage were lost or changed. Only marks are to be added, words stay.",
    stray: "These were right as they stood:",
    right: "Right answer",
    or: "or",
    signal: "Signal",
    form: "You wrote {a}; {b} was needed.",
    spell: "That is not a form of this verb. Check the spelling.",
    lesson: "Open the lesson",
    again: "Try again",
    next: "Next set",
    full: "All right, well done!",
  },
};

/**
 * One full set, written into the passage itself like an exam script. It is marked on the server
 * (/api/course/eng2/sets); every gap then shows its rule, its signal word and the lesson to go back to.
 */
export function SetRunner({ set, item, choices: fixed, box, open, rewrite, hunt, words, marks, base, lessons, next, locale }: { set: OpenSet & { slug: string }; /** Which question of the paper (lib/eng2/sets.ts). */ item: string; choices?: string[]; /** The phrases to choose from, printed above the passage. */ box?: BoxPhrase[]; /** Answers in the learner's own words: samples instead of one right answer. */ open?: boolean; /** Whole sentences to rewrite: written under the passage, not in it. */ rewrite?: boolean; /** Marked words, each with its field under the passage. */ words?: boolean; marks?: boolean; /** Wrong pronouns to find in the passage: nothing on the page says which. */ hunt?: boolean; base: string; /** Address of the module's page. */ lessons: string; next: string | null; locale: Locale }) {
  const t = T[locale];
  const { user, status } = useAccount();
  const { take } = useCourseMe();
  const draft = `eng2-set-${set.slug}`;
  const [given, setGiven] = useState<string[]>(() => set.cues.map(() => ""));
  const [res, setRes] = useState<(SetResult & { saved: boolean; me?: LearnerState | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const n = (x: number) => formatNumber(x, locale);

  // What was written stays when the page is left by accident.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(draft) ?? "null") as unknown;
      if (Array.isArray(had) && had.length === set.cues.length && had.every((x) => typeof x === "string")) queueMicrotask(() => setGiven(had as string[]));
    } catch {}
  }, [draft, set.cues.length]);
  const write = (i: number, v: string) => {
    const g = given.map((x, j) => (j === i ? v : x));
    setGiven(g);
    setErr(null);
    try {
      localStorage.setItem(draft, JSON.stringify(g));
    } catch {}
  };
  const choices = fixed ?? box?.flatMap((b) => b.forms);
  const [picked, setPicked] = useState<Record<number, string>>({});
  useEffect(() => {
    if (!hunt) return;
    try {
      const had = JSON.parse(localStorage.getItem(`${draft}-p`) ?? "null") as unknown;
      if (had && typeof had === "object" && Object.values(had).every((x) => typeof x === "string")) queueMicrotask(() => setPicked(had as Record<number, string>));
    } catch {}
  }, [draft, hunt]);
  const pick = (p: Record<number, string>) => {
    setPicked(p);
    setErr(null);
    try {
      localStorage.setItem(`${draft}-p`, JSON.stringify(p));
    } catch {}
  };
  // A passage of marks is one text, changed in place.
  const raw = marks ? set.pieces[0] : "";
  const [text, setText] = useState(raw);
  useEffect(() => {
    if (!raw) return;
    try {
      const had = localStorage.getItem(`${draft}-m`);
      if (had) queueMicrotask(() => setText(had));
    } catch {}
  }, [draft, raw]);
  const retext = (v: string) => {
    setText(v);
    setErr(null);
    try {
      localStorage.setItem(`${draft}-m`, v);
    } catch {}
  };
  const filled = marks ? Number(text.trim() !== raw && text.trim() !== "") : (hunt ? Object.values(picked) : given).filter((x) => x.trim()).length;
  const check = async () => {
    if (busy) return;
    if (!filled) return setErr(t.empty);
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/course/eng2/sets", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: set.slug, given: marks ? packText(text) : hunt ? pack(picked) : given }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as (SetResult & { saved: boolean; me?: LearnerState | null }) | null) : null;
    setBusy(false);
    if (!j) return setErr(r?.status === 429 ? t.slow : r?.status === 402 ? ICT_PRO[locale].setTitle : r?.status === 403 ? ICT_PRO[locale].enrol.tool : r?.status === 503 ? ICT_PRO[locale].later : t.net);
    setRes(j);
    try {
      localStorage.removeItem(draft);
      localStorage.removeItem(`${draft}-p`);
      localStorage.removeItem(`${draft}-m`);
    } catch {}
    if (j.saved) take(j.me);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const again = () => {
    setRes(null);
    setGiven(set.cues.map(() => ""));
    setPicked({});
    setText(raw);
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  // The cue is a direction ("use an adverb …"): long, so it wraps, and it tells how long the answer is.
  const told = item === "modifiers";
  const rule = (r: string) => RULES[item][r];
  const weak = res ? Object.entries(res.gaps.reduce<Record<string, number>>((m, g) => (g.right || g.unsure ? m : { ...m, [g.rule]: (m[g.rule] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]) : [];
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95";

  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
      {res && (
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5" role="status">
          <div className="flex items-center gap-4">
            <p className={cn("grid size-20 shrink-0 place-items-center rounded-full text-xl font-bold tabular-nums", res.right / res.total >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>
              {n(res.score)}/{n(res.marks)}
            </p>
            <div className="min-w-0">
              <p className="text-lg font-bold">{res.right === res.total ? t.full : `${t.got} ${n(res.score)}`}</p>
              {res.saved ? (
                <p className="text-sm text-muted-foreground">{t.saved}</p>
              ) : status === "ready" && !user ? (
                <Link href={`/${locale}/login?next=${encodeURIComponent(`${base}/tests/${set.slug}`)}`} className="text-sm font-semibold underline underline-offset-4">{t.login}</Link>
              ) : null}
            </div>
          </div>
          {res.gaps.some((g) => g.unsure) && <p className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.unsureN.replace("{n}", n(res.gaps.filter((g) => g.unsure).length))}</p>}
          {marks && <p className="mt-3 text-sm text-muted-foreground">{t.marksMade.replace("{n}", n(res.total)).replace("{a}", n(res.right)).replace("{m}", n(res.marks))}</p>}
          {res.lost > 0 && <p className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.lost.replace("{n}", n(res.lost))}</p>}
          {weak.length > 0 && (
            <>
              <h2 className="mb-1 mt-4 font-bold">{t.weak}</h2>
              <ul>
                {weak.map(([r, k]) => (
                  <li key={r} className="border-t border-border first:border-t-0">
                    <Link href={`${lessons}/${rule(r).lesson}`} className="flex min-h-12 items-center gap-3 rounded-xl px-1 py-2 hover:bg-muted/50">
                      <span className="min-w-0 flex-1 font-semibold">{rule(r).name}</span>
                      <span className="shrink-0 text-sm text-danger">{t.times.replace("{n}", n(k))}</span>
                      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <form
        className="rounded-3xl bg-card p-4 shadow-soft sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!res) void check();
        }}
      >
        {!res && <p className="mb-3 text-sm text-muted-foreground">{t.how[item]}</p>}
        {box && !res && (
          <ul aria-label={t.box} lang="en" className="mb-3 flex flex-wrap gap-1.5 rounded-2xl border border-border p-2.5">
            {box.map((b) => {
              const used = b.forms.some((f) => given.includes(f));
              return <li key={b.label} className={cn("rounded-full bg-muted px-3 py-1 text-sm font-semibold", used && "text-muted-foreground line-through")}>{b.label}</li>;
            })}
          </ul>
        )}
        {marks ? (res ? <MarksResult clean={res.clean} gaps={res.gaps} /> : <MarksBoard raw={raw} value={text} onChange={retext} locale={locale} />) : hunt ? <PronounHunt passage={set.pieces[0]} most={set.cues.length} picked={picked} onPick={pick} result={res} locale={locale} /> : <p lang="en" className={cn("text-[17px] leading-[2.6]", (box || open || rewrite || words) && "whitespace-pre-line", (rewrite || words) && "leading-[1.9]")}>
          {set.pieces.map((piece, i) => (
            <Fragment key={i}>
              {res && i > 0 ? piece.replace("___", phraseHalves(res.gaps[i - 1].answers[0])[1] || "___") : piece}
              {i < set.cues.length && rewrite && (
                <span>
                  <span className="text-sm text-muted-foreground">({String.fromCharCode(97 + i)})</span> <span className="underline decoration-foreground/40 underline-offset-4">{cut(set.cues[i])[0]}</span> <b className="text-sm">({cut(set.cues[i])[1]})</b>
                </span>
              )}
              {i < set.cues.length && words && (
                <span className="whitespace-nowrap">
                  <span className="text-sm text-muted-foreground">({String.fromCharCode(97 + i)})</span> <b className="underline decoration-foreground/40 underline-offset-4">{set.cues[i].split(" (")[0]}</b>
                </span>
              )}
              {i < set.cues.length && !rewrite && !words && (
                <span className={(open && res) || told ? undefined : "whitespace-nowrap"}>
                  <span className="text-sm text-muted-foreground">({String.fromCharCode(97 + i)})</span>
                  {res ? (
                    <b className={cn("ml-1 mr-0.5 rounded-lg px-2 py-1", open && "box-decoration-clone", res.gaps[i].right ? "bg-success-soft text-success" : res.gaps[i].unsure ? "bg-warning-soft" : "bg-danger-soft text-danger")}>{(res.gaps[i].right || res.gaps[i].unsure) && !box ? res.gaps[i].given.trim() : phraseHalves(res.gaps[i].answers[0])[0]}</b>
                  ) : (
                    <>
                      {choices ? (
                        <select
                          value={given[i]}
                          onChange={(e) => write(i, e.target.value)}
                          aria-label={t.gap.replace("{n}", String.fromCharCode(97 + i))}
                          className={cn("mx-1 inline-block h-9 rounded-t-lg border-0 border-b-2 border-foreground/40 bg-muted/60 px-2 text-center align-baseline font-semibold text-primary outline-none transition focus:border-foreground focus:bg-muted", box ? "w-44" : "w-[4.5rem]", !given[i] && "text-muted-foreground")}
                        >
                          <option value="" aria-label={t.pick}>___</option>
                          {choices.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      ) : <input
                        value={given[i]}
                        onChange={(e) => write(i, e.target.value)}
                        aria-label={`${t.gap.replace("{n}", String.fromCharCode(97 + i))}${set.cues[i] ? `: ${set.cues[i]}` : ""}`}
                        autoCapitalize="none"
                        autoCorrect="off"
                        autoComplete="off"
                        spellCheck={false}
                        maxLength={80}
                        className={cn(open && (!told || /phrase|clause|appositive/.test(set.cues[i])) ? "w-60 sm:w-80" : item === "connectors" ? "w-40 text-center" : "w-28 text-center sm:w-32", "mx-1 inline-block h-9 rounded-t-lg border-0 border-b-2 border-foreground/40 bg-muted/60 px-2 align-baseline font-semibold text-primary outline-none transition focus:border-foreground focus:bg-muted")}
                      />}
                      {set.cues[i] && <span className={cn("text-muted-foreground", told && "text-[15px]")}>({set.cues[i]})</span>}
                    </>
                  )}
                </span>
              )}
            </Fragment>
          ))}
        </p>}
        {words && !res && (
          <ol className="mt-5 grid gap-x-6 gap-y-3 border-t border-border pt-4 sm:grid-cols-2">
            {set.cues.map((cue, i) => (
              <li key={i}>
                <label className="grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-x-3">
                  <span className="text-[15px]" lang="en"><span className="text-muted-foreground">({String.fromCharCode(97 + i)})</span> <b>{cue.split(" (")[0]}</b> <span className="text-muted-foreground">({cue.split(" (")[1]}</span></span>
                  <input value={given[i]} onChange={(e) => write(i, e.target.value)} lang="en" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={40} className="h-10 w-full rounded-t-lg border-0 border-b-2 border-foreground/40 bg-muted/60 px-2 text-[16px] font-semibold text-primary outline-none transition focus:border-foreground focus:bg-muted" />
                </label>
              </li>
            ))}
          </ol>
        )}
        {rewrite && !res && (
          <ol className="mt-5 flex flex-col gap-4 border-t border-border pt-4">
            {set.cues.map((cue, i) => (
              <li key={i}>
                <label className="block">
                  <span className="mb-1.5 block text-[15px] leading-snug"><span className="text-muted-foreground">({String.fromCharCode(97 + i)})</span> <span lang="en">{cut(cue)[0]}</span> <b lang="en" className="whitespace-nowrap">→ {cut(cue)[1]}</b></span>
                  <textarea
                    rows={2}
                    lang="en"
                    value={given[i]}
                    onChange={(e) => write(i, e.target.value.replace(/\n/g, " "))}
                    placeholder={t.write}
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={240}
                    className="block w-full resize-none rounded-2xl border border-border bg-muted/40 px-3 py-2 text-[16px] font-semibold leading-relaxed text-primary outline-none transition focus:border-foreground/40"
                  />
                </label>
              </li>
            ))}
          </ol>
        )}
        {err && <p className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm" role="alert">{err}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {res ? (
            <>
              <button type="button" onClick={again} className={cn(btn, "bg-muted")}><RotateCcw className="size-4" /> {t.again}</button>
              {next && <Link href={`${base}/tests/${next}`} className={cn(btn, "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></Link>}
            </>
          ) : (
            <>
              <button type="submit" disabled={busy} className={cn(btn, "bg-go text-white disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.check}</button>
              {!marks && <span className="text-sm tabular-nums text-muted-foreground">{t.filled.replace("{n}", n(filled)).replace("{t}", n(set.cues.length))}</span>}
            </>
          )}
        </div>
      </form>

      {res && !(marks && !res.strays.length && !res.lost && res.right === res.total) && (
        <section>
          {(!marks || res.right < res.total) && <h2 className="mb-2 text-lg font-bold">{marks ? t.marksEach : t.each}</h2>}
          {(!marks || res.right < res.total) && <ol className="overflow-hidden rounded-3xl bg-card shadow-soft">
            {res.gaps.map((g, i) => marks && g.right ? null : (
              <li key={i} className="flex gap-3 border-b border-border px-4 py-4 last:border-b-0">
                {g.right ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" /> : g.unsure ? <CircleHelp className="mt-0.5 size-5 shrink-0 text-muted-foreground" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-danger" />}
                <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
                  {rewrite ? (
                    <>
                      <p><span className="text-muted-foreground">({String.fromCharCode(97 + i)})</span> <span lang="en">{cut(set.cues[i])[0]}</span> <b lang="en">→ {cut(set.cues[i])[1]}</b></p>
                      {g.right ? <p className="mt-1 font-semibold text-success" lang="en">{g.given.trim()}</p> : <SentenceDiff given={g.given} answers={[g.near ?? g.answers[0]]} yours={t.yours} right={t.right} />}
                      {others(g).length > 0 && <p className="mt-1 text-muted-foreground">{t.or}: <span lang="en">{others(g).join(` ${t.or} `)}</span></p>}
                      {!g.right && g.given.trim() && <p className="mt-1 text-sm text-muted-foreground">{t.other}</p>}
                    </>
                  ) : <p>
                    {marks ? <span className="text-muted-foreground">{rule(g.rule).name}: </span> : <span className="text-muted-foreground">({String.fromCharCode(97 + i)}){(g.cue || set.cues[i]) && ` ${g.cue || set.cues[i]}:`}</span>} {open && <span className="text-muted-foreground">{t.sample}: </span>}<b lang="en">{(hunt || told || words || item === "connectors" ? g.answers.slice(0, 4) : g.answers).join(` ${t.or} `)}</b>
                  </p>}
                  {(!g.right || open) && !rewrite && (
                    <p className={g.right ? "text-success" : g.unsure ? undefined : "text-danger"}>
                      {g.given.trim() ? <>{t.yours}: <span lang="en" className="font-semibold">{g.given.trim()}</span></> : hunt ? t.missed : t.none}
                    </p>
                  )}
                  {hunt && !g.right && g.given.trim() && <p className="text-sm text-muted-foreground">{t.other}</p>}
                  {g.unsure && <p>{words ? t.notListed : told ? t.kindOk : t.unsure}</p>}
                  {!g.right && g.given.trim() && <p>{g.wrote ? (g.needed && g.needed !== g.wrote ? t.form.replace("{a}", g.wrote).replace("{b}", g.needed) : null) : item === "verbs" ? t.spell : null}</p>}
                  <p className="mt-1">
                    {g.signal && <span className="mr-2 inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold">{t.signal}: {g.signal}</span>}
                    {rule(g.rule).why}{" "}
                    {!g.right && <Link href={`${lessons}/${rule(g.rule).lesson}`} className="whitespace-nowrap font-semibold underline underline-offset-4">{t.lesson}</Link>}
                  </p>
                </div>
              </li>
            ))}
          </ol>}
          {res.strays.length > 0 && (
            <p className="mt-3 rounded-2xl bg-warning-soft px-4 py-3 text-[15px]">
              {marks ? t.marksStray : t.stray} {res.strays.map((x, i) => <Fragment key={x.at}>{i > 0 && ", "}<b lang="en">{x.word}</b> → <span lang="en">{x.given || "…"}</span></Fragment>)}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
