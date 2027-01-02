"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { coachGlanceAction, type CoachGlance } from "@/app/actions/disha-skills";
import { reviseMissed } from "@/app/actions/practice";
import { acceptRoutineAction, plannerChoicesAction, previewRoutineAction, type RoutinePreview } from "@/app/actions/study-planner";
import { InlineText } from "@/components/content/math";
import { QuestionMd as Md } from "@/components/content/question-md";
import { at, digits } from "@/components/study/planner/parts";
import { CalendarDays, Check, CheckCircle2, Loader2, Play, Plus, Repeat, X, XCircle } from "@/components/icons";
import Link from "@/components/ui/link";
import type { AnswerResponse } from "@/lib/db/schema";
import { optionLetter } from "@/lib/exam/labels";
import type { PracticeCheck, PracticeQuestion } from "@/lib/exam/practice";
import type { CoachPart, QuizPart, RoutinePart, SkillPart } from "@/lib/help/skill-parts";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { dishaSkillText } from "@/lib/i18n/disha-skill";
import { duration, plannerText } from "@/lib/i18n/planner";
import type { DeskTool } from "@/lib/study/tools";
import type { RoutineSetup, RoutineSubject } from "@/lib/study/plan-items";
import { hm, parseHm, WEEK_ORDER } from "@/lib/study/planner-rules";
import { cn, href } from "@/lib/utils";

/*
 * Skills that work inside the talk: a quiz from our question bank, the routine, how ready they are. The message holds
 * only what was asked for (lib/help/skill-parts.ts); questions and results are read here, by the reader alone, and
 * nothing is saved before they press a button that says so.
 */
type Props<P extends SkillPart> = { part: P; locale: Locale; /** The newest message: it begins by itself. */ now: boolean; onAsk: (text: string) => void; onDesk: (tool: DeskTool) => void; onPart: (part: SkillPart) => void };

const box = "mt-3 rounded-2xl border border-border bg-background p-3.5 @md:p-4";
const main = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition active:scale-[0.98] disabled:opacity-50";
const soft = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-border/70 disabled:opacity-50";
const quiet = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4";

export default function DishaSkill(p: Props<SkillPart>) {
  const { part } = p;
  if (part.kind === "quiz") return <Quiz {...p} part={part} />;
  if (part.kind === "routine") return <Routine {...p} part={part} />;
  return <Coach {...p} part={part} />;
}

/** What has just come is brought into sight, without moving more than needed. */
function Seen({ now, children, ...data }: { now: boolean; children: ReactNode; className?: string } & Record<`data-${string}`, string>) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (now) el.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [now]);
  return (
    <div ref={el} {...data}>
      {children}
    </div>
  );
}
function Wait({ text }: { text: string }) {
  return (
    <p className={cn(box, "flex items-center gap-2.5 text-sm text-muted-foreground")} role="status">
      <Loader2 className="size-4 animate-spin" /> {text}
    </p>
  );
}
function Failed({ text, retry, onRetry }: { text: string; retry: string; onRetry: () => void }) {
  return (
    <div className={box} role="alert">
      <p className="text-sm">{text}</p>
      <button type="button" onClick={onRetry} className={cn(soft, "mt-2")}>
        {retry}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ quiz */

const CHOICE = new Set(["mcq_single", "mcq_multi", "true_false"]);
type Done = { right: boolean; id: string };

function Quiz({ part, locale, now, onPart }: Props<QuizPart>) {
  const S = dishaSkillText(locale);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, locale);
  const [questions, setQuestions] = useState<PracticeQuestion[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "none" | "failed" | "login" | "slow">(now && part.of === undefined ? "loading" : "idle");
  const [round, setRound] = useState(now && part.of === undefined ? 1 : 0);
  const [done, setDone] = useState<Done[]>([]);
  const [over, setOver] = useState(false);
  const begin = () => {
    setState("loading");
    setRound((r) => r + 1);
    setDone([]);
    setOver(false);
    setQuestions(null);
  };
  const { subjectId, count, locale: language } = part;
  const chapters = part.chapterIds.join();

  useEffect(() => {
    if (!round) return;
    const stop = new AbortController();
    fetch("/api/exams/practice/draw", {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: stop.signal,
      body: JSON.stringify({ mode: "learn", subjectIds: [subjectId], chapterIds: chapters ? chapters.split(",") : [], count: Math.max(3, count), locale: language, remember: false }),
    })
      .then(async (r) => {
        const d = (await r.json().catch(() => ({}))) as { questions?: PracticeQuestion[] };
        if (stop.signal.aborted) return;
        if (r.ok && d.questions?.length) {
          setQuestions(d.questions);
          setState("idle");
        } else setState(r.status === 401 ? "login" : r.status === 429 ? "slow" : r.status === 400 ? "none" : "failed");
      })
      .catch(() => !stop.signal.aborted && setState("failed"));
    return () => stop.abort();
  }, [round, subjectId, chapters, count, language]);

  if (state === "loading") return <Wait text={T.loading} />;
  if (state !== "idle") return <Failed text={state === "none" ? T.none : state === "login" ? S.login : state === "slow" ? S.slow : S.failed} retry={S.retry} onRetry={begin} />;
  if (!questions)
    return (
      <div className={cn(box, "flex flex-wrap items-center justify-between gap-3")} data-disha-quiz="idle">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{part.title}</p>
          {part.of !== undefined && <p className="text-sm text-muted-foreground">{T.before.replace("{n}", n(part.of)).replace("{c}", n(part.right ?? 0))}</p>}
        </div>
        <button type="button" onClick={begin} className={main}>
          <Play className="size-4" /> {part.of === undefined ? T.start : T.again}
        </button>
      </div>
    );
  if (over) return <QuizEnd locale={locale} done={done} onAgain={begin} count={part.count} />;
  const i = done.length;
  const q = questions[i];
  return (
    <Seen now={now} className={box} data-disha-quiz="on">
      <div className="flex items-center gap-3 text-xs font-semibold text-muted-foreground">
        <span className="tabular-nums">{T.at.replace("{i}", n(i + 1)).replace("{n}", n(questions.length))}</span>
        <span className="flex flex-1 gap-1" aria-hidden>
          {questions.map((x, k) => (
            <span key={x.id} className={cn("h-1.5 flex-1 rounded-full", done[k] ? (done[k].right ? "bg-success" : "bg-danger") : k === i ? "bg-foreground" : "bg-muted")} />
          ))}
        </span>
      </div>
      <One
        key={q.id}
        q={q}
        locale={locale}
        last={i === questions.length - 1}
        onNext={(right) => {
          const all = [...done, { id: q.id, right }];
          setDone(all);
          if (all.length < questions.length) return;
          setOver(true);
          onPart({ ...part, right: all.filter((x) => x.right).length, of: all.length });
        }}
      />
    </Seen>
  );
}

/** One question. A single choice is checked as it is pressed; the right answer comes only after that, from the server. */
function One({ q, locale, last, onNext }: { q: PracticeQuestion; locale: Locale; last: boolean; onNext: (right: boolean) => void }) {
  const S = dishaSkillText(locale);
  const T = S.quiz;
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [told, setTold] = useState<PracticeCheck | null>(null);
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!told) return;
    next.current?.focus({ preventScroll: true });
    next.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [told]);
  const choice = CHOICE.has(q.type);
  const multi = q.type === "mcq_multi";

  const check = async (response: AnswerResponse | null) => {
    setState("busy");
    const r = await fetch("/api/exams/practice/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: q.id, response }) }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as PracticeCheck | null) : null;
    setState(d ? "" : "failed");
    if (d) setTold(d);
  };
  const mine = (): AnswerResponse | null => (choice ? (picked.length ? { optionIds: picked } : null) : text.trim() ? (q.type === "numeric" ? { value: text.trim().slice(0, 60) } : { text: text.trim() }) : null);

  return (
    <div className="mt-3">
      <Md className="text-[15.5px] leading-relaxed">{q.stem}</Md>
      {multi && !told && <p className="mt-1 text-xs text-muted-foreground">{T.multi}</p>}
      {choice ? (
        <div className={cn("mt-3 grid gap-2", q.type === "true_false" && "grid-cols-2")}>
          {q.options.map((o, k) => {
            const on = picked.includes(o.id);
            const right = told?.correctOptionIds.includes(o.id);
            const say = q.type === "true_false" && (o.text === "true" || o.text === "false") ? (locale === "bn" ? (o.text === "true" ? "সত্য" : "মিথ্যা") : o.text === "true" ? "True" : "False") : o.text;
            return (
              <button
                key={o.id}
                type="button"
                disabled={!!told || state === "busy"}
                aria-pressed={on}
                data-option
                onClick={() => {
                  if (multi) return setPicked(on ? picked.filter((x) => x !== o.id) : [...picked, o.id]);
                  setPicked([o.id]);
                  void check({ optionIds: [o.id] });
                }}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-left text-[15px] leading-snug transition",
                  told ? (right ? "border-success bg-success/10" : on ? "border-danger bg-danger-soft" : "border-border opacity-70") : on ? "border-foreground bg-muted" : "border-border hover:bg-muted",
                )}
              >
                {q.type !== "true_false" && <span className="w-5 shrink-0 text-center font-semibold text-muted-foreground">{optionLetter(k, q.language, locale)}</span>}
                <span className="min-w-0 flex-1 break-words">
                  <InlineText text={say} />
                </span>
                {right && <CheckCircle2 aria-hidden className="size-5 shrink-0 text-success" />}
                {told && on && !right && <XCircle aria-hidden className="size-5 shrink-0 text-danger" />}
              </button>
            );
          })}
        </div>
      ) : (
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !told && mine() && (e.preventDefault(), void check(mine()))}
          disabled={!!told}
          maxLength={300}
          inputMode={q.type === "numeric" ? "decimal" : "text"}
          aria-label={T.type}
          placeholder={T.type}
          className="mt-3 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-base outline-none focus:border-foreground"
        />
      )}
      {told && (
        <div className={cn("mt-3 rounded-xl p-3.5", told.correct ? "bg-success/10" : "bg-danger-soft")} role="status" data-told={told.correct ? "right" : "wrong"}>
          <p className={cn("text-sm font-semibold", told.correct ? "text-success" : "text-danger")}>{told.correct ? T.right : T.wrong}</p>
          {!told.correct && told.expected && (
            <p className="mt-1 text-sm">
              <InlineText text={T.answer.replace("{a}", () => told.expected!)} />
            </p>
          )}
          {told.explanation && <Md className="mt-1.5 text-[14.5px] leading-relaxed">{told.explanation}</Md>}
        </div>
      )}
      {state === "failed" && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {S.failed}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-2">
        {!told && (
          <button type="button" disabled={state === "busy"} onClick={() => void check(null)} className={cn(quiet, "text-muted-foreground")}>
            {T.skip}
          </button>
        )}
        {!told && (!choice || multi || state === "failed") && (
          <button type="button" disabled={state === "busy" || !mine()} onClick={() => void check(mine())} className={main}>
            {T.check}
          </button>
        )}
        {state === "busy" && choice && !multi && <Loader2 aria-hidden className="mr-2 size-5 animate-spin text-muted-foreground" />}
        {told && (
          <button ref={next} type="button" onClick={() => onNext(told.correct)} className={cn(main, "ml-auto max-sm:w-full")} data-next>
            {last ? T.finish : T.next}
          </button>
        )}
      </div>
    </div>
  );
}

function QuizEnd({ locale, done, count, onAgain }: { locale: Locale; done: Done[]; count: number; onAgain: () => void }) {
  const S = dishaSkillText(locale);
  const T = S.quiz;
  const n = (v: number) => formatNumber(v, locale);
  const wrong = done.filter((d) => !d.right).map((d) => d.id);
  const [kept, setKept] = useState<"" | "busy" | "done" | "failed">("");
  return (
    <div className={box} data-disha-quiz="over">
      <p className="text-lg font-bold">{T.done.replace("{n}", n(done.length)).replace("{c}", n(done.length - wrong.length))}</p>
      <p className="text-sm text-muted-foreground">{wrong.length ? T.some : T.all}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {wrong.length > 0 &&
          (kept === "done" ? (
            <p role="status" className="inline-flex min-h-11 flex-wrap items-center gap-x-2 text-sm font-semibold">
              <Check aria-hidden className="size-4 text-success" /> {T.kept}
              <Link href={href(locale, "/dashboard/review")} className="underline underline-offset-4">
                {T.cards}
              </Link>
            </p>
          ) : (
            <button
              type="button"
              disabled={kept === "busy"}
              onClick={async () => {
                setKept("busy");
                const r = await reviseMissed(wrong).catch(() => null);
                setKept(r?.n === undefined ? "failed" : "done");
              }}
              className={main}
              data-revise
            >
              <Repeat className="size-4" /> {T.revise.replace("{n}", n(wrong.length))}
            </button>
          ))}
        <button type="button" onClick={onAgain} className={soft}>
          {T.more.replace("{n}", n(count))}
        </button>
      </div>
      {kept === "failed" && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {S.failed}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ routine */

const TIMES = [60, 120, 180, 240, 360];

function Routine({ part, locale, now, onDesk }: Props<RoutinePart>) {
  const S = dishaSkillText(locale);
  const T = S.routine;
  const P = plannerText(locale);
  const [open, setOpen] = useState(now);
  const [choices, setChoices] = useState<RoutineSubject[] | null>(null);
  const [subjects, setSubjects] = useState<RoutineSubject[]>([]);
  const [extra, setExtra] = useState("");
  const [minutes, setMinutes] = useState(part.minutes ?? 120);
  const [from, setFrom] = useState("18:00");
  const [until, setUntil] = useState(part.until ?? "");
  const [seen, setSeen] = useState<{ week: RoutinePreview; setup: RoutineSetup } | null>(null);
  const [busy, setBusy] = useState(false);
  const [on, setOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let live = true;
    plannerChoicesAction(locale)
      .then((c) => {
        if (!live) return;
        const mine = (c?.subjects ?? []).map((s) => ({ name: s.name.slice(0, 60), subjectId: s.id }));
        setChoices(mine);
        // Theirs are ticked to begin with.
        setSubjects((v) => (v.length ? v : mine));
      })
      .catch(() => live && setChoices([]));
    return () => {
      live = false;
    };
  }, [open, locale]);

  const say = (e?: string) => setError(e ? (P.errors[e] ?? S.failed) : S.failed);
  const make = async () => {
    if (!subjects.length) return setError(T.empty);
    setBusy(true);
    setError(null);
    const start = Math.min(parseHm(from) ?? 18 * 60, 24 * 60 - 30);
    // One sitting is never longer than what there is of the day.
    const setup: RoutineSetup = { subjects: subjects.slice(0, 20), days: WEEK_ORDER.filter((d) => d !== 5).map((weekday) => ({ weekday, startMin: start, minutes: Math.min(minutes, 24 * 60 - start) })), session: minutes < 45 ? 25 : 45, breakMin: 10 };
    const r = await previewRoutineAction(setup, locale, { until: until || undefined, draft: true }).catch(() => ({ error: "failed" }));
    setBusy(false);
    if ("error" in r) return say(r.error);
    setSeen({ week: r, setup });
  };
  const accept = async () => {
    if (!seen) return;
    setBusy(true);
    setError(null);
    const r = await acceptRoutineAction(seen.week.sessions, { until: until || undefined, setup: seen.setup }).catch(() => ({ error: "failed" }));
    setBusy(false);
    if (r.error) return say(r.error);
    setOn(true);
  };

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={cn(soft, "mt-3")}>
        <CalendarDays className="size-4" /> {T.start}
      </button>
    );
  const alert = error && (
    <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
      {error}
    </p>
  );
  if (on)
    return (
      <div className={box} role="status" data-disha-routine="on">
        <p className="flex items-center gap-2 font-semibold">
          <CheckCircle2 aria-hidden className="size-5 text-success" /> {T.on}
        </p>
        <button type="button" onClick={() => onDesk("planner")} className={cn(soft, "mt-3")}>
          {T.open}
        </button>
      </div>
    );

  if (seen) {
    const { sessions, weak, daysLeft } = seen.week;
    return (
      <div className={box} data-disha-routine="seen">
        <p className="font-semibold">{T.sum.replace("{n}", digits(sessions.length, locale)).replace("{h}", duration(sessions.reduce((n, s) => n + s.minutes, 0), locale))}</p>
        {daysLeft !== null && daysLeft >= 0 && daysLeft <= 60 && <p className="text-sm text-muted-foreground">{P.auto.examIn.replace("{n}", digits(daysLeft, locale))}</p>}
        {weak.length > 0 && <p className="text-sm text-muted-foreground">{P.auto.weak.replace("{list}", weak.join("; "))}</p>}
        <ul className="mt-3 max-h-80 divide-y divide-border overflow-y-auto overscroll-contain rounded-xl border border-border">
          {WEEK_ORDER.map((wd) => {
            const list = sessions.filter((s) => s.weekday === wd);
            return list.length ? (
              <li key={wd} className="flex flex-col gap-1 px-3.5 py-2.5 text-sm @md:flex-row @md:gap-3">
                <span className="w-24 shrink-0 font-semibold">{P.days[wd]}</span>
                <span className="min-w-0 flex-1">
                  {list.map((s) => (
                    <span key={s.startMin} className="flex gap-2.5">
                      <span className="w-12 shrink-0 tabular-nums text-muted-foreground">{at(s.startMin, locale)}</span>
                      <span className="min-w-0 break-words">
                        {s.subject}
                        {s.note && <span className="text-muted-foreground"> · {s.note}</span>}
                      </span>
                    </span>
                  ))}
                </span>
              </li>
            ) : null;
          })}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          {T.off} {T.nothing}
        </p>
        {alert}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void accept()} className={main} data-accept-routine>
            {busy && <Loader2 className="size-4 animate-spin" />} {T.yes}
          </button>
          <button type="button" disabled={busy} onClick={() => setSeen(null)} className={soft}>
            {T.change}
          </button>
        </div>
      </div>
    );
  }

  const has = (s: RoutineSubject) => subjects.some((x) => x.name === s.name);
  const all = [...(choices ?? []), ...subjects.filter((s) => !choices?.some((c) => c.name === s.name))];
  const add = () => {
    const name = extra.trim().slice(0, 60);
    if (name && !subjects.some((s) => s.name.toLowerCase() === name.toLowerCase())) setSubjects([...subjects, { name, subjectId: null }]);
    setExtra("");
  };
  const field = "h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-base outline-none focus:border-foreground";
  return (
    <div className={cn(box, "flex flex-col gap-4")} data-disha-routine="ask">
      <Group title={T.subjects}>
        {choices === null && <Loader2 className="size-5 animate-spin text-muted-foreground" />}
        <div className="flex flex-wrap gap-2">
          {all.map((s) => (
            <Chip key={s.name} on={has(s)} onClick={() => setSubjects(has(s) ? subjects.filter((x) => x.name !== s.name) : [...subjects, s])}>
              {s.name}
              {!s.subjectId && <X className="size-3.5" />}
            </Chip>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())} maxLength={60} placeholder={T.addPh} aria-label={T.add} className={field} />
          <button type="button" onClick={add} disabled={!extra.trim()} className={cn(soft, "shrink-0")}>
            <Plus className="size-4" /> {T.put}
          </button>
        </div>
      </Group>
      <Group title={T.time}>
        <div className="flex flex-wrap gap-2">
          {[...new Set([...TIMES, minutes])].sort((a, b) => a - b).map((m) => (
            <Chip key={m} on={m === minutes} onClick={() => setMinutes(m)}>
              {duration(m, locale)}
            </Chip>
          ))}
        </div>
      </Group>
      <div className="grid grid-cols-2 gap-3">
        <label className="min-w-0 text-sm font-semibold">
          {T.from}
          <input type="time" value={from} onChange={(e) => setFrom(e.target.value || hm(18 * 60))} className={cn(field, "mt-1.5 font-normal")} />
        </label>
        <label className="min-w-0 text-sm font-semibold">
          {T.exam}
          <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className={cn(field, "mt-1.5 font-normal")} />
        </label>
      </div>
      {alert}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" disabled={busy || choices === null} onClick={() => void make()} className={main} data-make-routine>
          {busy && <Loader2 className="size-4 animate-spin" />} {busy ? T.making : T.make}
        </button>
        <button type="button" onClick={() => onDesk("planner")} className={quiet}>
          {T.whole}
        </button>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", on ? "bg-foreground text-background" : "bg-muted hover:bg-border/70")}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ coach */

function Coach({ locale, now, onAsk, onDesk }: Props<CoachPart>) {
  const S = dishaSkillText(locale);
  const T = S.coach;
  const n = (v: number) => formatNumber(v, locale);
  const pc = (v: number) => `${n(Math.round(v * 100))}%`;
  const [open, setOpen] = useState(now);
  const [got, setGot] = useState<CoachGlance | "failed" | null>(null);
  const load = useCallback(
    () =>
      coachGlanceAction(locale)
        .then((g) => setGot(g ?? "failed"))
        .catch(() => setGot("failed")),
    [locale],
  );
  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={cn(soft, "mt-3")}>
        {T.see}
      </button>
    );
  if (!got) return <Wait text={T.loading} />;
  if (got === "failed") return <Failed text={S.failed} retry={S.retry} onRetry={() => (setGot(null), void load())} />;
  if (got.pct === null || !got.answered)
    return (
      <div className={box} data-disha-coach="none">
        <p className="text-sm">{T.none}</p>
        <button type="button" onClick={() => onAsk(T.askAny)} className={cn(main, "mt-3")}>
          {S.quiz.start}
        </button>
      </div>
    );
  const shift = got.change === null ? 0 : Math.round(got.change * 100);
  return (
    <Seen now={now} className={box} data-disha-coach="seen">
      <div className="flex items-center gap-4">
        <p className="text-4xl font-bold tabular-nums">{pc(got.pct)}</p>
        <p className="text-sm text-muted-foreground">
          {T.sum.replace("{n}", n(got.answered))}
          {shift !== 0 && <span className="block">{(shift > 0 ? T.up : T.down).replace("{n}", n(Math.abs(shift)))}</span>}
        </p>
      </div>
      {got.weak.length > 0 ? (
        <>
          <h3 className="mt-4 text-sm font-semibold">{T.weak}</h3>
          <ul className="mt-1 divide-y divide-border">
            {got.weak.map((w) => (
              <li key={`${w.subject}${w.chapter}`} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="min-w-0 break-words font-medium">{w.chapter ?? w.subject}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">{pc(w.pct)}</span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    <span className="block h-full rounded-full bg-foreground" style={{ width: `${Math.max(3, Math.round(w.pct * 100))}%` }} />
                  </span>
                </span>
                <button type="button" onClick={() => onAsk(w.chapter ? T.askChapter.replace("{c}", w.chapter) : T.askSubject.replace("{s}", w.subject))} className={cn(soft, "shrink-0")} data-quiz-weak>
                  {T.ask}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm">{T.fine}</p>
      )}
      {got.strong && <p className="mt-2 text-sm text-muted-foreground">{T.strong.replace("{t}", got.strong)}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={() => onDesk("coach")} className={soft}>
          {T.whole}
        </button>
        {got.due > 0 && (
          <Link href={href(locale, "/dashboard/review")} className={quiet}>
            {T.due.replace("{n}", n(got.due))}
          </Link>
        )}
      </div>
    </Seen>
  );
}
