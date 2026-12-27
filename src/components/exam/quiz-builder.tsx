"use client";

import { Check, Dumbbell, Loader2, RotateCcw, Shuffle, Sparkles, Target, Timer, Zap, ChevronDown } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import Link from "@/components/ui/link";
import { defaultLevelId, splitByGroup, type MinePick } from "@/lib/exam/quiz-defaults";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { PracticeRunner, type PracticeQ } from "./practice-runner";

export type QuizRow = {
  levelId: string;
  levelSlug: string;
  parentSlug: string | null;
  subjectSlug: string;
  levelName: string;
  subjectId: string;
  subjectName: string;
  chapterId: string | null;
  chapterName: string | null;
  type: string;
  difficulty: string;
  n: number;
  unseen: number;
  mistakes: number;
  saved: number;
  board: number;
};

type Source = "all" | "unseen" | "mistakes" | "saved" | "board";
type Mode = "quiz" | "free";
const SIZES = [5, 10, 20, 30, 50];
const PACES = [30, 45, 60, 90, 120, 0];
// Mirrors CUSTOM_COUNT_MIN/MAX and CUSTOM_TOTAL_MAX in lib/exam/custom.ts (server-only module).
const COUNT_MIN = 3;
const COUNT_MAX = 100;
const TOTAL_MAX = 240;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(v)));
const TYPES = ["mcq_single", "mcq_multi", "true_false", "fill_blank", "numeric"] as const;
const DIFFS = ["easy", "medium", "hard"] as const;

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/**
 * Build-your-own quiz with many options: where questions come from (whole bank, unseen, past
 * mistakes, saved), class, subjects, chapters, question types, difficulty, size, time per question
 * (or none) and option shuffling — with live counts for every choice and quick presets.
 * Two modes: a timed quiz (an exam attempt, kept in history) or free practice (answers checked one
 * at a time on the server, nothing stored).
 */
export function QuizBuilder({
  rows,
  locale,
  t,
  q,
  initial,
  mine,
}: {
  rows: QuizRow[];
  locale: Locale;
  t: Dict["exams"];
  q: Dict["quiz"];
  /** Start on this subject / chapter (links from the performance coach: ?subject=&chapter=). */
  initial?: { subject?: string; chapter?: string; source?: "board" };
  /** The member's class and group (their setup at /welcome): opens on their class, their group's subjects first. */
  mine?: MinePick | null;
}) {
  const router = useRouter();
  const n = (v: number) => formatNumber(v, locale);

  const levels = useMemo(() => {
    const m = new Map<string, { id: string; slug: string; name: string; n: number }>();
    for (const r of rows) {
      const cur = m.get(r.levelId) ?? { id: r.levelId, slug: r.levelSlug, name: r.levelName, n: 0 };
      cur.n += r.n;
      m.set(r.levelId, cur);
    }
    const list = [...m.values()];
    const own = defaultLevelId(rows, mine);
    return own ? [...list.filter((l) => l.id === own), ...list.filter((l) => l.id !== own)] : list;
  }, [rows, mine]);
  const mineLevel = useMemo(() => defaultLevelId(rows, mine), [rows, mine]);

  const [source, setSource] = useState<Source>(initial?.source ?? "all");
  const startRow = initial?.subject ? rows.find((r) => r.subjectId === initial.subject && (!initial.chapter || r.chapterId === initial.chapter)) : undefined;
  const [level, setLevel] = useState<string>(startRow?.levelId ?? mineLevel ?? levels[0]?.id ?? "");
  const [allSubjects, setAllSubjects] = useState(false);
  const [subjects, setSubjects] = useState<string[]>(startRow ? [startRow.subjectId] : []);
  const [chapters, setChapters] = useState<string[]>(startRow?.chapterId && initial?.chapter ? [startRow.chapterId] : []);
  const [types, setTypes] = useState<string[]>([]);
  const [diffs, setDiffs] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [pace, setPace] = useState(45);
  // Typed values: a custom count, and a custom total time in minutes (replaces the pace).
  const [customCount, setCustomCount] = useState<string | null>(null);
  const [customMinutes, setCustomMinutes] = useState<string | null>(null);
  const [shuffle, setShuffle] = useState(true);
  const [mode, setMode] = useState<Mode>("quiz");
  const [practice, setPractice] = useState<{ n: number; questions: PracticeQ[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = (r: QuizRow) => (source === "all" ? r.n : r[source]);
  const inLevel = rows.filter((r) => r.levelId === level);
  const subjectList = (() => {
    const m = new Map<string, { id: string; slug: string; name: string; n: number }>();
    for (const r of inLevel) {
      const cur = m.get(r.subjectId) ?? { id: r.subjectId, slug: r.subjectSlug, name: r.subjectName, n: 0 };
      cur.n += pick(r);
      m.set(r.subjectId, cur);
    }
    return [...m.values()];
  })();
  // Only on the member's own class: their group's subjects first, the others behind one chip.
  const grouped = level === mineLevel ? splitByGroup(subjectList, mine?.group, levels.find((l) => l.id === level)?.slug, mine?.subjects) : { mine: subjectList, other: [] };
  const shownSubjects = allSubjects ? [...grouped.mine, ...grouped.other] : [...grouped.mine, ...grouped.other.filter((s) => subjects.includes(s.id))];
  const hiddenCount = grouped.other.filter((s) => !subjects.includes(s.id)).length;
  const chapterList = (() => {
    if (subjects.length !== 1) return [];
    const m = new Map<string, { id: string; name: string; n: number }>();
    for (const r of inLevel) {
      if (r.subjectId !== subjects[0] || !r.chapterId) continue;
      const cur = m.get(r.chapterId) ?? { id: r.chapterId, name: r.chapterName ?? "—", n: 0 };
      cur.n += pick(r);
      m.set(r.chapterId, cur);
    }
    return [...m.values()];
  })();

  const matching = inLevel.filter(
    (r) =>
      (!subjects.length || subjects.includes(r.subjectId)) &&
      (!chapters.length || (r.chapterId && chapters.includes(r.chapterId))) &&
      (!types.length || types.includes(r.type)) &&
      (!diffs.length || diffs.includes(r.difficulty)),
  );
  const available = matching.reduce((s, r) => s + pick(r), 0);
  const countFor = (filter: (r: QuizRow) => boolean) => inLevel.filter(filter).reduce((s, r) => s + pick(r), 0);
  const sourceCount = (s: Source) => inLevel.reduce((sum, r) => sum + (s === "all" ? r.n : r[s]), 0);
  const typedCount = customCount !== null && customCount.trim() !== "" ? clamp(Number(customCount) || COUNT_MIN, COUNT_MIN, COUNT_MAX) : null;
  const typedMinutes = customMinutes !== null && customMinutes.trim() !== "" ? clamp(Number(customMinutes) || 1, 1, TOTAL_MAX) : null;
  const wanted = typedCount ?? count;
  const total = Math.min(wanted, available);
  const minutes = typedMinutes ?? (pace ? Math.max(1, Math.ceil((total * pace) / 60)) : 0);
  const timed = typedMinutes !== null || pace > 0;

  const reset = () => {
    setSource("all");
    setSubjects([]);
    setChapters([]);
    setTypes([]);
    setDiffs([]);
    setCount(10);
    setPace(45);
    setCustomCount(null);
    setCustomMinutes(null);
    setShuffle(true);
  };

  const errorText = (e: unknown) => (e === "invalid" ? q.tooFew : e === "max_attempts" ? t.quizLimit : e === "unauthorized" ? t.loginToStart : t.notOpen);

  type Override = Partial<{ source: Source; count: number; pace: number }>;
  const drawPractice = async (override?: Override) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/exams/practice/draw", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        levelId: level || null,
        subjectIds: override ? [] : subjects,
        chapterIds: override ? [] : chapters,
        types: override ? [] : types,
        difficulties: override ? [] : diffs,
        source: override?.source ?? source,
        count: override?.count ?? wanted,
        shuffleOptions: shuffle,
        locale,
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (res?.ok && Array.isArray(data.questions)) {
      setPractice((p) => ({ n: (p?.n ?? 0) + 1, questions: data.questions }));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setPractice(null); // a failed "new set" goes back to the builder, where the error shows
    setError(errorText(data.error));
  };

  const start = async (override?: Override) => {
    if (mode === "free") return drawPractice(override);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/exams/custom", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        levelId: level || null,
        subjectIds: override ? [] : subjects,
        chapterIds: override ? [] : chapters,
        types: override ? [] : types,
        difficulties: override ? [] : diffs,
        source: override?.source ?? source,
        count: override?.count ?? wanted,
        secondsPerQuestion: override?.pace ?? pace,
        totalMinutes: override ? null : typedMinutes,
        shuffleOptions: shuffle,
        locale,
      }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && data.attemptId) return router.push(`/${locale}/exams/attempt/${data.attemptId}`);
    setBusy(false);
    setError(errorText(data.error));
  };

  const chip = (on: boolean, disabled?: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition",
      on ? "border-foreground bg-foreground text-background" : "border-border bg-card",
      disabled && !on && "opacity-40",
    );
  const muted = (on: boolean) => cn("text-xs", on ? "text-background/70" : "text-muted-foreground");

  const presets: { icon: typeof Zap; label: string; run: () => void; n: number }[] = [
    { icon: Zap, label: q.presetQuick, run: () => start({ source: "all", count: 5, pace: 45 }), n: sourceCount("all") },
    { icon: Sparkles, label: q.presetNew, run: () => start({ source: "unseen", count: 20, pace: 45 }), n: sourceCount("unseen") },
    { icon: RotateCcw, label: q.presetMistakes, run: () => start({ source: "mistakes", count: 20, pace: 60 }), n: sourceCount("mistakes") },
    { icon: Target, label: q.presetExam, run: () => start({ source: "all", count: 50, pace: 60 }), n: sourceCount("all") },
  ];

  if (practice) {
    return <PracticeRunner key={practice.n} questions={practice.questions} locale={locale} t={t} q={q} onExit={() => setPractice(null)} onNewSet={() => drawPractice()} />;
  }

  return (
    <div className="flex flex-col gap-5">
      {/* LinkedIn-style: one card, a few dropdowns, the rarely changed parts folded away. */}
      <div className="flex flex-col gap-4 bg-card p-4 shadow-soft sm:rounded-2xl sm:p-5">
        {/* Mode: two segments in one line, the hint under it. */}
        <div>
          <div role="radiogroup" aria-label={q.mode} className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
            {(
              [
                ["quiz", Timer, q.modeQuiz],
                ["free", Dumbbell, q.modeFree],
              ] as const
            ).map(([m, Ico, label]) => (
              <button key={m} type="button" role="radio" aria-checked={mode === m} data-mode={m} onClick={() => setMode(m)} className={cn("flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition", mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}>
                <Ico className="size-4" /> {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 px-1 text-xs text-muted-foreground">{mode === "free" ? q.modeFreeHint : q.modeQuizHint}</p>
        </div>

        {/* One-tap starts as a scrolling row of chips. */}
        <div>
          <p className="mb-2 text-sm font-semibold">{q.presets}</p>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {presets.map((p) => (
              <button key={p.label} type="button" disabled={busy || p.n < 3} onClick={p.run} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-semibold transition hover:bg-muted disabled:opacity-40">
                <p.icon className="size-4" /> {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {q.source}
            <select value={source} onChange={(e) => (setSource(e.target.value as typeof source), setChapters([]))} className="h-11 w-full rounded-xl bg-muted px-3 text-[15px] font-medium outline-none focus:ring-2 focus:ring-foreground/15">
              {(["all", "unseen", "mistakes", "saved", "board"] as const).map((s) => (
                <option key={s} value={s}>
                  {q.sources[s]} ({n(sourceCount(s))})
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t.quizLevel}
            <select value={level} onChange={(e) => (setLevel(e.target.value), setSubjects([]), setChapters([]))} className="h-11 w-full rounded-xl bg-muted px-3 text-[15px] font-medium outline-none focus:ring-2 focus:ring-foreground/15">
              {levels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({n(l.n)}){l.id === mineLevel ? ` · ${q.mineLevel}` : ""}
                </option>
              ))}
            </select>
            {mineLevel && (
              <span className="text-xs font-normal text-muted-foreground">
                {q.forYou}{" "}
                <Link href={`/${locale}/welcome`} className="font-semibold text-foreground underline underline-offset-2">
                  {q.changeClass}
                </Link>
              </span>
            )}
          </label>
        </div>

        {subjectList.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">{t.quizSubject}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => (setSubjects([]), setChapters([]))} className={chip(subjects.length === 0)}>
                {q.any}
              </button>
              {shownSubjects.map((s) => (
                <button key={s.id} type="button" onClick={() => (setSubjects(toggle(subjects, s.id)), setChapters([]))} className={chip(subjects.includes(s.id), !s.n)}>
                  {subjects.includes(s.id) && <Check className="size-3.5" />}
                  {s.name} <span className={muted(subjects.includes(s.id))}>{n(s.n)}</span>
                </button>
              ))}
              {grouped.other.length > 0 && (
                <button type="button" data-more-subjects onClick={() => setAllSubjects((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 py-2 text-sm font-medium text-muted-foreground">
                  {allSubjects ? q.fewerSubjects : `${q.moreSubjects} (${n(hiddenCount)})`}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Chapters folded: a dropdown-like row that opens the list. */}
        <details className="group rounded-2xl bg-muted/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            <span>
              {q.pickChapters}
              <span className="ml-2 font-normal text-muted-foreground">{chapters.length ? q.selectedN.replace("{n}", n(chapters.length)) : q.any}</span>
            </span>
            <ChevronDown className="size-4 transition group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4">
            {subjects.length !== 1 && <p className="mb-2 text-xs text-muted-foreground">{q.chaptersHint}</p>}
            {chapterList.length > 0 && (
              <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
                <button type="button" onClick={() => setChapters([])} className={chip(chapters.length === 0)}>
                  {q.any}
                </button>
                {chapterList.map((c) => (
                  <button key={c.id} type="button" onClick={() => setChapters(toggle(chapters, c.id))} className={chip(chapters.includes(c.id), !c.n)}>
                    {chapters.includes(c.id) && <Check className="size-3.5" />}
                    {c.name} <span className={muted(chapters.includes(c.id))}>{n(c.n)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </details>

        {/* How many and how fast: two dropdowns side by side ("custom" opens a number box). */}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t.quizCount}
            <select
              value={customCount !== null ? "custom" : String(count)}
              onChange={(e) => (e.target.value === "custom" ? setCustomCount(String(count)) : (setCount(Number(e.target.value)), setCustomCount(null)))}
              className="h-11 w-full rounded-xl bg-muted px-3 text-[15px] font-medium outline-none focus:ring-2 focus:ring-foreground/15"
            >
              {SIZES.map((s) => (
                <option key={s} value={s} disabled={s > available && s !== SIZES[0]}>
                  {n(s)}
                </option>
              ))}
              <option value="custom">{q.custom}</option>
            </select>
            {customCount !== null && (
              <input
                type="number"
                inputMode="numeric"
                min={COUNT_MIN}
                max={COUNT_MAX}
                autoFocus
                value={customCount}
                onChange={(e) => setCustomCount(e.target.value)}
                onBlur={() => setCustomCount(String(typedCount ?? count))}
                className="h-10 rounded-xl border border-border bg-card px-3 text-center font-semibold outline-none focus:border-foreground/40"
                aria-label={q.customCount.replace("{min}", n(COUNT_MIN)).replace("{max}", n(COUNT_MAX))}
              />
            )}
          </label>
          {mode !== "free" ? (
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              {t.quizPace}
              <select
                value={customMinutes !== null ? "custom" : String(pace)}
                onChange={(e) => (e.target.value === "custom" ? setCustomMinutes(String(minutes || 10)) : (setPace(Number(e.target.value) as typeof pace), setCustomMinutes(null)))}
                className="h-11 w-full rounded-xl bg-muted px-3 text-[15px] font-medium outline-none focus:ring-2 focus:ring-foreground/15"
              >
                {PACES.map((s) => (
                  <option key={s} value={s}>
                    {s ? `${n(s)} ${t.seconds}` : q.noTimer}
                  </option>
                ))}
                <option value="custom">{q.custom}</option>
              </select>
              {customMinutes !== null && (
                <span className="flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={TOTAL_MAX}
                    autoFocus
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(e.target.value)}
                    onBlur={() => setCustomMinutes(String(typedMinutes ?? 10))}
                    className="h-10 w-full rounded-xl border border-border bg-card px-3 text-center font-semibold outline-none focus:border-foreground/40"
                  />
                  <span className="shrink-0 font-normal">{q.minutes}</span>
                </span>
              )}
            </label>
          ) : (
            <span />
          )}
        </div>

        {/* Rarely changed: folded. */}
        <details className="group rounded-2xl bg-muted/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            {q.moreOptions}
            <ChevronDown className="size-4 transition group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-4 px-4 pb-4">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{q.types}</legend>
              <div className="flex flex-wrap gap-2">
                {TYPES.map((ty) => {
                  const c = countFor((r) => r.type === ty);
                  return (
                    <button key={ty} type="button" onClick={() => setTypes(toggle(types, ty))} className={chip(types.includes(ty), !c)}>
                      {q.typeNames[ty]} <span className={muted(types.includes(ty))}>{n(c)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">{q.difficulty}</legend>
              <div className="flex flex-wrap gap-2">
                {DIFFS.map((d) => {
                  const c = countFor((r) => r.difficulty === d);
                  return (
                    <button key={d} type="button" onClick={() => setDiffs(toggle(diffs, d))} className={chip(diffs.includes(d), !c)}>
                      {q.levels[d]} <span className={muted(diffs.includes(d))}>{n(c)}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
              <span className="flex items-center gap-2">
                <Shuffle className="size-4" /> {q.shuffle}
              </span>
              <input type="checkbox" checked={shuffle} onChange={(e) => setShuffle(e.target.checked)} className="size-5 accent-[var(--primary)]" />
            </label>
          </div>
        </details>
      </div>

      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-10 flex flex-col gap-3 rounded-3xl border border-border bg-card/95 p-4 shadow-float backdrop-blur sm:flex-row sm:items-center sm:justify-between md:bottom-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{q.summaryTitle}</p>
          <p className="font-semibold">
            {q.summaryQuestions.replace("{n}", n(total))} · {mode === "free" ? q.summaryFree : timed ? q.summaryTime.replace("{m}", n(minutes)) : q.summaryUntimed}
          </p>
          <p className="text-xs text-muted-foreground">
            {n(available)} {t.available}
            {available < 3 && <span className="text-danger"> — {q.tooFew}</span>}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={reset} className="inline-flex h-12 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted">
            <RotateCcw className="size-4" /> <span className="hidden sm:inline">{q.reset}</span>
          </button>
          <button
            type="button"
            onClick={() => start()}
            disabled={busy || available < 3}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50 sm:flex-none"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : mode === "free" ? <Dumbbell className="size-4" /> : <Shuffle className="size-4" />}{" "}
            {busy ? t.starting : mode === "free" ? q.startPractice : t.startQuiz}
          </button>
        </div>
      </div>
      {error && <p className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
