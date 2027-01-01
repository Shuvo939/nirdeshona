"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Seg } from "@/components/course-kit/bench";
import { Check, CircleX, Clock, Loader2, Play, RotateCcw, X } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { lessonPathOf } from "@/lib/course-kit/kit";
import { SPRINTS, type SprintAsk } from "@/lib/course-kit/sprint";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { isRight, kindOf, rightAnswerText, type Answer } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";
import { M } from "./maths-text";
import { useCourseMe } from "./me";

export const SPRINT_T = {
  bn: {
    from: "কোন পাঠ থেকে", mine: "যা পড়েছি", all: "পুরো কোর্স", unit: "একটি অধ্যায়", pick: "অধ্যায় বাছো", long: "কতক্ষণ", size: "{n}টি প্রশ্ন, {m} মিনিট",
    best: "তোমার সেরা: {r}/{n}", start: "শুরু করো", busy: "প্রশ্ন আসছে…", few: "এখান থেকে যথেষ্ট প্রশ্ন হয় না। অন্য পাঠ বাছো।", none: "এখনো কোনো পাঠ শেষ করোনি। পুরো কোর্স থেকে শুরু করো।", failed: "প্রশ্ন আনা গেল না। আবার চেষ্টা করো।",
    how: "একটি করে প্রশ্ন আসবে। উত্তর দিলেই পরেরটি। কোথায় ভুল হলো, শেষে কারণসহ দেখবে।", of: "{n} / {all}", next: "পরেরটি", skip: "বাদ দাও", type: "উত্তর লেখো", yes: "সত্য", no: "মিথ্যা",
    stop: "চ্যালেঞ্জ বন্ধ করবে?", stopText: "এ পর্যন্ত দেওয়া উত্তরগুলো থাকবে না।", stopGo: "বন্ধ করো", stopName: "চ্যালেঞ্জ বন্ধ করো",
    done: "সময় লেগেছে {t}", timeUp: "সময় শেষ", record: "নতুন সেরা!", perfect: "একটিও ভুল হয়নি।", wrong: "যেগুলো আবার দেখা দরকার", yours: "তোমার উত্তর", right: "ঠিক উত্তর", blank: "দাওনি", lesson: "পাঠটি দেখো", again: "আরেকবার", change: "বাছাই বদলাও", right1: "ঠিক", wrong1: "ভুল",
  },
  en: {
    from: "From which lessons", mine: "Lessons I have done", all: "The whole course", unit: "One chapter", pick: "Choose a chapter", long: "How long", size: "{n} questions, {m} minutes",
    best: "Your best: {r}/{n}", start: "Start", busy: "Getting questions…", few: "There are not enough questions here. Choose other lessons.", none: "You haven't finished a lesson yet. Start with the whole course.", failed: "Couldn't get the questions. Please try again.",
    how: "Questions come one at a time; answer, and the next one is there. At the end you see what went wrong, and why.", of: "{n} / {all}", next: "Next", skip: "Skip", type: "Type your answer", yes: "True", no: "False",
    stop: "Stop the challenge?", stopText: "The answers you have given will be lost.", stopGo: "Stop", stopName: "Stop the challenge",
    done: "Time taken: {t}", timeUp: "Time is up", record: "A new best!", perfect: "Not a single mistake.", wrong: "Worth another look", yours: "Your answer", right: "Right answer", blank: "No answer", lesson: "See the lesson", again: "Once more", change: "Change the choice", right1: "Right", wrong1: "Wrong",
  },
};
type From = "mine" | "all" | "unit";
export type Round = { asks: SprintAsk[]; seconds: number };
const btn = "inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 font-semibold transition active:scale-95 disabled:opacity-50";

const bestKey = (kit: string, n: number) => `nd-sprint-${kit}-${n}`;
function readBest(kit: string, n: number): number | null {
  try {
    const v = Number(localStorage.getItem(bestKey(kit, n)) ?? NaN);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
function keepBest(kit: string, n: number, v: number) {
  try {
    localStorage.setItem(bestKey(kit, n), String(v));
  } catch {
    /* private mode: the best is only for this visit */
  }
}

/** Short questions of the course's lessons against the clock. Practice: marked here, kept nowhere but the best result on this device. */
export function Sprint({ locale }: { locale: Locale }) {
  const t = SPRINT_T[locale];
  const kit = useKit();
  const { me, outline } = useCourseMe();
  const [from, setFrom] = useState<From | null>(null);
  const [unit, setUnit] = useState("");
  const [n, setN] = useState<number>(SPRINTS[0].n);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [round, setRound] = useState<(Round & { id: number }) | null>(null);
  const done = useMemo(() => outline.flatMap((u) => u.lessons).filter((l) => me?.lessons[l.key]?.done).map((l) => l.key), [outline, me]);
  // Someone who has done a few lessons begins with those; the others with the whole course.
  const where: From = from ?? (done.length >= 4 ? "mine" : "all");
  const num = (v: number) => formatNumber(v, locale);
  const units = outline.filter((u) => u.lessons.length);

  const start = async () => {
    if (where === "mine" && !done.length) return setErr(t.none);
    const lessons = where === "mine" ? done : where === "unit" ? units.find((u) => u.slug === (unit || units[0].slug))?.lessons.map((l) => l.key) : undefined;
    setBusy(true);
    setErr("");
    const r = await fetch(`${kit.api}/sprint`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ n, lessons }) }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { asks?: SprintAsk[]; error?: string } | null;
    setBusy(false);
    if (!r?.ok || !j?.asks) return setErr(j?.error === "few" ? t.few : t.failed);
    const size = SPRINTS.find((s) => s.n === n)!;
    // Fewer questions than asked for: as much time for each.
    setRound((had) => ({ asks: j.asks!, seconds: Math.round((size.minutes * 60 * j.asks!.length) / size.n), id: (had?.id ?? 0) + 1 }));
  };
  if (round) return <Running key={round.id} round={round} t={t} locale={locale} kitId={kit.id} busy={busy} again={() => void start()} change={() => setRound(null)} />;
  return (
    <section className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <p className="text-[15px] leading-relaxed">{t.how}</p>
      <Seg title={t.from} value={where} options={[["mine", t.mine], ["unit", t.unit], ["all", t.all]] as const} onChange={(v) => (setFrom(v), setErr(""))} />
      {where === "unit" && (
        <select aria-label={t.pick} value={unit || units[0]?.slug} onChange={(e) => setUnit(e.target.value)} className="h-12 w-full max-w-md rounded-2xl border border-border bg-background px-3 font-semibold">
          {units.map((u) => <option key={u.slug} value={u.slug}>{u.title}</option>)}
        </select>
      )}
      <Seg title={t.long} value={n} options={SPRINTS.map((s) => [s.n, t.size.replace("{n}", num(s.n)).replace("{m}", num(s.minutes))] as const)} onChange={setN} />
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => void start()} disabled={busy} className={cn(btn, "bg-go text-white max-sm:w-full")}>
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Play className="size-5" />} {busy ? t.busy : t.start}
        </button>
        <Best kitId={kit.id} n={n} text={(r) => t.best.replace("{r}", num(r)).replace("{n}", num(n))} />
      </div>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
    </section>
  );
}

function Best({ kitId, n, text }: { kitId: string; n: number; text: (r: number) => string }) {
  // Only after something has been pressed or loaded: the page itself is the same for everyone.
  const [best, setBest] = useState<number | null>(null);
  useEffect(() => {
    queueMicrotask(() => setBest(readBest(kitId, n)));
  }, [kitId, n]);
  return best === null ? null : <p className="text-sm font-semibold text-muted-foreground">{text(best)}</p>;
}

/** One round, question by question, then what went wrong. `onEnd`: the level check (course-kit/plan.tsx) makes something else of it; no best is kept then. */
export function Running({ round, t, locale, kitId, busy, again, change, onEnd }: { round: Round; t: (typeof SPRINT_T)["bn"]; locale: Locale; kitId: string; busy: boolean; again: () => void; change: () => void; onEnd?: (given: (Answer | null)[]) => void }) {
  const { asks, seconds } = round;
  const [given, setGiven] = useState<(Answer | null)[]>([]);
  const [text, setText] = useState("");
  const [left, setLeft] = useState(seconds);
  const [over, setOver] = useState(false);
  const [record, setRecord] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const at = given.length;
  const ended = over || at >= asks.length;
  const num = (v: number) => formatNumber(v, locale);
  const clock = (s: number) => `${num(Math.floor(s / 60))}:${s % 60 < 10 ? num(0) : ""}${num(s % 60)}`;
  const right = given.filter((a, i) => a && isRight(asks[i].q, a)).length;

  useEffect(() => {
    if (ended) return;
    const end = performance.now() + left * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setLeft(s);
      if (!s) setOver(true);
    }, 250);
    return () => clearInterval(id);
    // The clock runs from the first question to the last, whatever is drawn in between.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  useEffect(() => {
    field.current?.focus({ preventScroll: true });
  }, [at]);
  useEffect(() => {
    if (!ended) return;
    if (onEnd) return onEnd(given);
    const had = readBest(kitId, asks.length);
    if (right > 0 && (had === null || right > had)) {
      keepBest(kitId, asks.length, right);
      queueMicrotask(() => setRecord(true));
    }
    // Once, when it ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);

  const give = (a: Answer | null) => {
    setGiven([...given, a]);
    setText("");
  };
  const stop = async () => {
    if (!at || (await confirmNow({ title: t.stop, text: t.stopText, confirmLabel: t.stopGo }, locale))) change();
  };

  if (ended) {
    const wrong = asks.map((a, i) => ({ ...a, mine: given[i] ?? null })).filter((a) => !a.mine || !isRight(a.q, a.mine));
    return (
      <div className="flex flex-col gap-4">
        {!onEnd && <section role="status" className="rounded-3xl bg-card p-6 text-center shadow-soft">
          <p className="text-4xl font-bold tabular-nums">{num(right)}/{num(asks.length)}</p>
          <p className="mt-1 text-[15px] text-muted-foreground">{over ? t.timeUp : t.done.replace("{t}", clock(seconds - left))}{record ? `, ${t.record}` : ""}</p>
          {!wrong.length && <p className="mt-1 font-semibold">{t.perfect}</p>}
          <div className="mt-4 flex justify-center gap-2 max-sm:grid max-sm:grid-cols-2">
            <button type="button" onClick={change} className={cn(btn, "bg-muted max-sm:px-2")}>{t.change}</button>
            <button type="button" onClick={again} disabled={busy} className={cn(btn, "bg-go text-white max-sm:px-2")}>{busy ? <Loader2 className="size-5 animate-spin" /> : <RotateCcw className="size-5" />} {t.again}</button>
          </div>
        </section>}
        {wrong.length > 0 && (
          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-bold">{t.wrong}</h2>
            <ol className="mt-2 divide-y divide-border">
              {wrong.map((a) => (
                <li key={a.q.q} className="py-4 text-[15px] leading-relaxed">
                  <p className="whitespace-pre-line font-semibold"><M>{a.q.q.replace(/_{3,}/g, "______")}</M></p>
                  <p className="mt-1.5 flex items-start gap-1.5"><CircleX className="mt-1 size-4 shrink-0 text-danger" /><span>{t.yours}: <M>{a.mine ? told(a, t) : t.blank}</M></span></p>
                  <p className="flex items-start gap-1.5"><Check className="mt-1 size-4 shrink-0 text-success" /><span>{t.right}: <b><M>{kindOf(a.q) === "tf" ? (((a.q as { a: boolean }).a) ? t.yes : t.no) : rightAnswerText(a.q)}</M></b></span></p>
                  <p className="mt-1 text-muted-foreground"><M>{a.q.why}</M></p>
                  <Link href={`/${locale}${lessonPathOf(a.lesson)}`} className="mt-1 inline-block font-semibold underline underline-offset-4">{t.lesson}</Link>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    );
  }

  const { q } = asks[at];
  const kind = kindOf(q);
  const typed = kind === "fill" || kind === "number";
  const options = kind === "tf" ? [t.yes, t.no] : kind === "mcq" ? (q as { options: string[] }).options : [];
  const [before, after] = typed && q.q.includes("___") ? [q.q.slice(0, q.q.indexOf("___")), q.q.slice(q.q.indexOf("___")).replace(/^_+/, "")] : [q.q, ""];
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-muted-foreground">{t.of.replace("{n}", num(at + 1)).replace("{all}", num(asks.length))}</span>
        <span role="timer" className={cn("ml-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-muted px-3 font-bold tabular-nums", left <= 30 && "bg-danger-soft text-danger")}><Clock className="size-4" /> {clock(left)}</span>
        <button type="button" onClick={() => void stop()} aria-label={t.stopName} className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><X className="size-4" /></button>
      </div>
      <ol className="flex gap-1" aria-hidden>
        {asks.map((a, i) => <li key={i} className={cn("h-1.5 flex-1 rounded-full", i >= at ? "bg-muted" : given[i] && isRight(a.q, given[i]!) ? "bg-success" : "bg-danger", i === at && "bg-foreground/40")} />)}
      </ol>
      <p className="sr-only" role="status">{at > 0 && (given[at - 1] && isRight(asks[at - 1].q, given[at - 1]!) ? t.right1 : t.wrong1)}</p>
      {typed ? (
        <form onSubmit={(e) => (e.preventDefault(), text.trim() && give({ kind: kind as "fill" | "number", text }))} className="flex flex-col gap-4">
          <p className="min-h-24 whitespace-pre-line text-lg font-semibold leading-relaxed"><M>{`${before}${after || q.q.includes("___") ? "______" : ""}${after.replace(/_{3,}/g, "______")}`}</M></p>
          <input ref={field} value={text} onChange={(e) => setText(e.target.value)} aria-label={t.type} placeholder={t.type} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="next" className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-lg outline-none focus:border-foreground/50" />
          <div className="flex gap-2">
            <button type="button" onClick={() => give(null)} className={cn(btn, "bg-muted max-sm:flex-1")}>{t.skip}</button>
            <button type="submit" disabled={!text.trim()} className={cn(btn, "bg-foreground text-background max-sm:flex-1")}>{t.next}</button>
          </div>
        </form>
      ) : (
        <>
          <p className="min-h-16 whitespace-pre-line text-lg font-semibold leading-relaxed"><M>{q.q.replace(/_{3,}/g, "______")}</M></p>
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((o, i) => (
              <button key={`${at}-${i}`} type="button" onClick={() => give(kind === "tf" ? { kind: "tf", value: i === 0 } : { kind: "mcq", pick: i })} className="min-h-12 rounded-2xl border-[1.5px] border-border px-4 py-2.5 text-left transition hover:border-foreground/40 hover:bg-muted/40 active:scale-[0.99]"><M>{o}</M></button>
            ))}
          </div>
          <button type="button" onClick={() => give(null)} className={cn(btn, "self-start bg-muted")}>{t.skip}</button>
        </>
      )}
    </section>
  );
}

const told = (a: { q: SprintAsk["q"]; mine: Answer | null }, t: (typeof SPRINT_T)["bn"]) => (a.mine?.kind === "mcq" ? (a.q as { options: string[] }).options[a.mine.pick] : a.mine?.kind === "tf" ? (a.mine.value ? t.yes : t.no) : a.mine && "text" in a.mine ? a.mine.text : "");
