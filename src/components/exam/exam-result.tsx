import { normalizeText } from "@/lib/grading/normalize";
import { Award, BookOpen, CheckCircle2, ChevronRight, CircleDashed, Clock, Crown, Gauge, Hourglass, Medal, MinusCircle, Repeat, Shuffle, Sparkles, Target, TrendingUp, Trophy, XCircle } from "@/components/icons";
import type { ReactNode } from "react";

import { Markdown } from "@/components/content/markdown";
import { Segments } from "@/components/course-kit/segments";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { inlineText, usesBlanks } from "@/lib/exam/blanks";
import { ResultPdf } from "@/components/pdf/result-pdf";
import { humanDuration, shortDuration } from "@/lib/exam/format";
import type { LeaderRow } from "@/lib/exam/stats";
import type { OwnMarking } from "@/lib/exam/own-mark";
import type { MarkCost } from "@/lib/exam/payer";
import type { getAttemptView } from "@/lib/exam/view";
import { boardLabel } from "@/lib/exam/boards";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { creditText } from "@/lib/i18n/credits";
import { resultsText } from "@/lib/i18n/results";
import { pctOf } from "@/lib/exam/results-view";
import { QUESTION_MAX } from "@/lib/ict/tutor-rules";
import type { AnswerResponse } from "@/lib/db/schema";
import { getDict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

import { MarkNow } from "./mark-now";
import { RemoveResultButton } from "./remove-result";
import { ResultActions } from "./result-actions";
import { ResultReview, type Outcome, type ReviewItem } from "./result-review";
import { tfText } from "@/lib/exam/labels";

type View = NonNullable<Awaited<ReturnType<typeof getAttemptView>>>;

export type ResultExtras = {
  rank: { rank: number; of: number; percentile: number } | null;
  leaders: LeaderRow[];
  avgPct: number | null;
  bestPct: number | null;
  /** Question id → % of students who got it right (only questions with enough answers). */
  rates: Record<string, number>;
  retakeHref: string | null;
  /** Where "remove this result" goes back to (default: the dashboard's results). */
  listHref?: string;
  loginHref: string;
  userId: string;
  /** For the PDF: who took it (null = guest) and the page address. */
  candidate: { name: string; username: string | null } | null;
  url: string;
  /** Where a shared result leads others: the exam itself (the result page is only its owner's). */
  shareUrl: string;
  /** The same exam taken before this one. */
  before?: { id: string; score: number; max: number; timeMs: number; right: number | null } | null;
  /** Written answers wait for credits: what marking them takes. */
  mark?: MarkCost | null;
  /** …and their own AI could mark some of them. */
  own?: OwnMarking | null;
};

function outcomeOf(q: View["questions"][number]): Outcome {
  if (q.status === "pending" || q.status === "needs_review" || q.status === "waiting") return "pending";
  if (q.status === "unanswered") return "skipped";
  const s = q.score ?? 0;
  if (s >= q.marks && q.marks > 0) return "correct";
  if (s > 0) return "partial";
  return "wrong";
}

/** Right, wrong and empty answers in one question: each blank of a fill-in counts on its own. */
function unitsOf(q: View["questions"][number], o: Outcome): { correct: number; wrong: number; skipped: number } {
  const key = q.gapKey;
  if (key && key.length > 1 && o !== "pending") {
    const given = q.response && "blanks" in q.response ? q.response.blanks : [];
    const u = { correct: 0, wrong: 0, skipped: 0 };
    key.forEach((acc, i) => {
      const a = normalizeText(given[i] ?? "");
      if (!a) u.skipped++;
      else if (acc.some((x) => normalizeText(x) === a)) u.correct++;
      else u.wrong++;
    });
    return u;
  }
  if (o === "correct") return { correct: 1, wrong: 0, skipped: 0 };
  if (o === "wrong" || o === "partial") return { correct: 0, wrong: 1, skipped: 0 };
  if (o === "skipped") return { correct: 0, wrong: 0, skipped: 1 };
  return { correct: 0, wrong: 0, skipped: 0 };
}

/** Score ring as SVG (no chart library). */
function Ring({ pct, color, children }: { pct: number; color: string; children: ReactNode }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-[5.5rem] shrink-0 sm:size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="11" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round" className="transition-[stroke-dasharray] duration-700" strokeDasharray={`${(Math.max(0, Math.min(100, pct)) / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function ExamResult({ locale, view, stems, parents, extras }: { locale: Locale; view: View; stems: Record<string, ReactNode>; parents: Record<string, ReactNode>; extras: ResultExtras }) {
  const t = getDict(locale).exams;
  const L = getDict(locale).pdf;
  const X = resultsText(locale);
  const { attempt, exam } = view;
  const grading = attempt.status === "grading" || attempt.status === "submitted";
  // The AI has done what it can and a teacher must mark the rest: the total is only what is marked so far.
  const waiting = grading ? view.questions.filter((q) => q.status === "needs_review" && q.score == null).length : 0;
  // Practice answers nobody has paid the marking of yet.
  const unpaid = view.questions.filter((q) => q.status === "waiting").length;
  const incomplete = waiting + unpaid > 0 && !view.questions.some((q) => q.status === "pending");
  const pct = attempt.maxScore > 0 ? Math.round((Math.max(0, attempt.totalScore) / attempt.maxScore) * 100) : 0;
  const qs = view.questions;
  const outcomes = qs.map(outcomeOf);
  // Counted per answer: a question with five blanks is five answers (two right, three wrong…), not one.
  const tally = qs.reduce(
    (acc, q, i) => {
      const u = unitsOf(q, outcomes[i]);
      return { correct: acc.correct + u.correct, wrong: acc.wrong + u.wrong, skipped: acc.skipped + u.skipped };
    },
    { correct: 0, wrong: 0, skipped: 0 },
  );
  const correct = tally.correct;
  const partial = 0;
  const wrong = tally.wrong;
  const skipped = tally.skipped;
  const attempted = correct + partial + wrong;
  const accuracy = attempted > 0 ? Math.round(((correct + partial * 0.5) / attempted) * 100) : 0;
  const negativeLost = qs.reduce((s, q) => s + ((q.score ?? 0) < 0 ? -(q.score ?? 0) : 0), 0);
  const timeTaken = attempt.submittedAt ? attempt.submittedAt.getTime() - attempt.startedAt.getTime() : 0;
  const timed = qs.filter((q) => q.timeSpentMs > 0);
  // Time per answer: a question with five blanks is five answers, so its time is shared out.
  const answersIn = (q: (typeof qs)[number]) => Math.max(1, q.gapKey?.length ?? 1);
  const multi = qs.some((q) => answersIn(q) > 1);
  const timedAnswers = timed.reduce((s, q) => s + answersIn(q), 0);
  const avgTime = timedAnswers ? timed.reduce((s, q) => s + q.timeSpentMs, 0) / timedAnswers : 0;
  const typeName = (ty: string) => (t.types as Record<string, string>)[ty] ?? ty;
  const maxTime = Math.max(1, ...qs.map((q) => q.timeSpentMs));
  const fastest = timed.length ? timed.reduce((a, b) => (a.timeSpentMs <= b.timeSpentMs ? a : b)) : null;
  const slowest = timed.length ? timed.reduce((a, b) => (a.timeSpentMs >= b.timeSpentMs ? a : b)) : null;
  const passed = exam.passMarks != null && !grading ? attempt.totalScore >= exam.passMarks : null;
  const grade = pct >= 80 ? 0 : pct >= 65 ? 1 : pct >= 50 ? 2 : 3;
  const verdict = grading ? (incomplete ? t.incomplete : t.gradingShort) : t.gradeLabels[grade];
  // Lifted toward white so it reads on the dark hero.
  const tone = `color-mix(in srgb, ${pct >= 80 ? "var(--success)" : pct >= 50 ? "var(--warning)" : "var(--danger)"} 75%, white)`;
  const beforePct = extras.before ? pctOf(extras.before) : 0;
  const pending = outcomes.filter((o) => o === "pending").length;
  const mine = !!extras.userId && view.attempt.userId === extras.userId;
  const D = getDict(locale).dash.results;
  const no = (i: number) => (qs[i].partLabel ? `${formatNumber(i + 1, locale)}(${qs[i].partLabel})` : formatNumber(i + 1, locale));

  // Results by topic (when the paper has two or more).
  const topics = new Map<string, { n: number; got: number; max: number; right: number }>();
  qs.forEach((q, i) => {
    if (!q.topic) return;
    const k = topics.get(q.topic) ?? { n: 0, got: 0, max: 0, right: 0 };
    k.n++;
    k.got += Math.max(0, q.score ?? 0);
    k.max += q.marks;
    if (outcomes[i] === "correct") k.right++;
    topics.set(q.topic, k);
  });
  // Marks lost by chapter; answers still waiting for a mark aren't lost.
  const chapters = new Map<string, { name: string; subject: string; to: string; got: number; max: number }>();
  qs.forEach((q, i) => {
    const p = q.place;
    if (!p || outcomes[i] === "pending") return;
    const id = p.chapterId ?? p.subjectId;
    const subject = locale === "bn" ? p.subjectBn : (p.subjectEn ?? p.subjectBn);
    const k = chapters.get(id) ?? { name: (locale === "bn" ? p.chapterBn : (p.chapterEn ?? p.chapterBn)) ?? subject, subject, to: practiseHref(q), got: 0, max: 0 };
    k.got += Math.max(0, q.score ?? 0);
    k.max += q.marks;
    chapters.set(id, k);
  });
  const lost = [...chapters.entries()].filter(([, c]) => c.max - c.got > 0).sort((a, b) => b[1].max - b[1].got - (a[1].max - a[1].got));
  const manySubjects = new Set(lost.map(([, c]) => c.subject)).size > 1;
  const pick = (r: AnswerResponse | null) => (r && "optionIds" in r ? r.optionIds : []);
  /** The question as text, for Disha: what was asked, what the student wrote and what is right. */
  const askText = (q: (typeof qs)[number]) => {
    const r = q.response;
    const words = (ids: string[]) => q.options.filter((o) => ids.includes(o.id)).map((o) => o.text).join(", ");
    const given = !r ? "" : "text" in r ? r.text : "value" in r ? String(r.value) : "blanks" in r ? r.blanks.join(", ") : "pairs" in r ? q.options.map((o) => `${o.text} → ${r.pairs[o.id] ?? "—"}`).join("; ") : words(pick(r));
    const right = q.options.some((o) => o.isCorrect) ? q.options.filter((o) => o.isCorrect).map((o) => o.text).join(", ") : q.gapKey ? q.gapKey.map((g) => g[0]).join(", ") : q.type === "matching" ? q.options.map((o) => `${o.text} → ${o.matchKey ?? "—"}`).join("; ") : (q.correctText ?? "");
    return [
      X.ask.text,
      [q.parentStem?.slice(0, 500), q.stem.slice(0, 600)].filter(Boolean).join("\n\n"),
      q.options.length && q.type !== "matching" ? `${X.ask.options}: ${q.options.map((o) => o.text).join(" | ").slice(0, 250)}` : "",
      `${X.ask.mine}: ${given.slice(0, 300) || X.ask.none}`,
      right && `${X.ask.right}: ${right.slice(0, 200)}`,
    ]
      .filter(Boolean)
      .join("\n\n")
      // A picture as its description: Disha gets words, and the box shows no address.
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt: string) => `(${X.ask.figure}: ${alt || "—"})`)
      .slice(0, QUESTION_MAX);
  };
  function practiseHref(q: (typeof qs)[number]) {
    return href(locale, `/exams/practice?subject=${q.place!.subjectId}${q.place!.chapterId ? `&chapter=${q.place!.chapterId}` : ""}`);
  }

  // Results by question type.
  const types = new Map<string, { n: number; got: number; max: number }>();
  qs.forEach((q) => {
    const k = types.get(q.type) ?? { n: 0, got: 0, max: 0 };
    k.n++;
    k.got += Math.max(0, q.score ?? 0);
    k.max += q.marks;
    types.set(q.type, k);
  });

  const items: ReviewItem[] = qs.map((q, i) => {
    const chosen = q.response && "optionIds" in q.response ? q.response.optionIds : [];
    const text = q.response && "text" in q.response ? q.response.text : q.response && "value" in q.response ? q.response.value : null;
    const blanks = usesBlanks(q);
    const isText = !q.options.length && q.type !== "matching" && !blanks;
    const order = q.type === "matching" && q.display?.kind === "order";
    return {
      id: q.id,
      no: no(i),
      outcome: outcomes[i],
      score: q.status === "pending" || q.status === "needs_review" || q.status === "waiting" ? (q.score ?? null) : (q.score ?? 0),
      marks: q.marks,
      timeMs: q.timeSpentMs,
      flagged: q.flagged,
      saved: !!q.saved,
      ask: outcomes[i] === "pending" ? null : askText(q),
      similar: q.place ? `${practiseHref(q)}&like=${q.id}` : null,
      canRevise: mine && outcomes[i] !== "pending",
      parentId: q.parentId,
      showParent: !!q.parentId && q.parentId !== qs[i - 1]?.parentId,
      stem: stems[q.id],
      parent: q.parentId ? (parents[q.parentId] ?? null) : null,
      options:
        q.type === "matching"
          ? []
          : q.options.map((o) => ({ id: o.id, text: q.type === "true_false" ? tfText(o.text, q.language, locale) : o.text, isCorrect: o.isCorrect, picked: chosen.includes(o.id) })),
      lang: q.language,
      textAnswer: isText ? (text ?? "") : null,
      correctText: isText && !q.model && outcomes[i] !== "correct" ? (q.correctText ?? null) : null,
      model: q.model && q.correctText ? <Markdown className="prose-nd max-w-none text-[15px] [&>*+p]:mt-2.5! [&>*:first-child]:mt-0 [&>*:last-child]:mb-0" math>{q.correctText}</Markdown> : undefined,
      feedback: q.feedback ?? null,
      explanation: q.explanation ?? null,
      pastPaper: q.pastPaper ? [q.pastPaper.exam, boardLabel(q.pastPaper.authority, locale), q.pastPaper.year ? formatNumber(q.pastPaper.year, locale) : null].filter(Boolean).join(" · ") || null : null,
      othersPct: extras.rates[q.id] ?? null,
      needsReview: q.status === "needs_review",
      unpaid: q.status === "waiting",
      gap: blanks || inlineText(q) ? { q: { type: q.type, stem: q.stem, display: q.display }, response: q.response, right: blanks ? (q.gapKey ?? []) : [[]], notes: q.gapNotes ?? null } : null,
      order: order ? { options: q.options.map((o) => ({ id: o.id, text: o.text, matchKey: o.matchKey ?? null })), picked: q.response && "pairs" in q.response ? q.response.pairs : null } : null,
      matching:
        q.type === "matching" && !order
          ? q.options.map((o) => ({ left: o.text, picked: q.response && "pairs" in q.response ? (q.response.pairs[o.id] ?? null) : null, right: o.matchKey ?? null }))
          : null,
    };
  });

  const stat = (icon: ReactNode, value: string, label: string, tone: string) => (
    <div className="flex flex-col items-center gap-1.5 rounded-2xl bg-card p-2.5 text-center shadow-soft sm:flex-row sm:gap-3 sm:p-4 sm:text-left">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl sm:size-10", tone)}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-base leading-none sm:text-xl">{value}</span>
        <span className="mt-1 block truncate text-[11px] text-muted-foreground sm:text-xs">{label}</span>
      </span>
    </div>
  );

  const num = (v: number) => formatNumber(Math.round(v * 100) / 100, locale);
  const avgOf = (o: Outcome) => {
    const list = timed.filter((q) => outcomes[qs.indexOf(q)] === o);
    return list.length ? list.reduce((a, q) => a + q.timeSpentMs, 0) / list.reduce((a, q) => a + answersIn(q), 0) : 0;
  };
  // Where others did well and this student didn't, and the other way round.
  const rated = qs.flatMap((q, i) => (extras.rates[q.id] === undefined ? [] : [{ i, rate: extras.rates[q.id], o: outcomes[i] }]));
  const easyMissed = rated.filter((r) => r.rate >= 60 && (r.o === "wrong" || r.o === "skipped")).sort((a, b) => b.rate - a.rate).slice(0, 5).map((r) => r.i);
  const hardRight = rated.filter((r) => r.rate <= 40 && r.o === "correct").sort((a, b) => a.rate - b.rate).slice(0, 5).map((r) => r.i);

  const time = (
        <section className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
          <div className="grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-2xl bg-muted p-3">
              <p className="font-semibold">{humanDuration(avgTime, locale)}</p>
              <p className="text-xs text-muted-foreground">{multi ? t.avgPerAnswer : t.avgPerQuestion}</p>
            </div>
            <div className="rounded-2xl bg-success-soft p-3">
              <p className="font-semibold">{fastest ? humanDuration(fastest.timeSpentMs, locale) : "—"}</p>
              <p className="text-xs text-muted-foreground">
                {t.fastest}
                {fastest && ` (#${no(qs.indexOf(fastest))})`}
              </p>
            </div>
            <div className="rounded-2xl bg-warning-soft p-3">
              <p className="font-semibold">{slowest ? humanDuration(slowest.timeSpentMs, locale) : "—"}</p>
              <p className="text-xs text-muted-foreground">
                {t.slowest}
                {slowest && ` (#${no(qs.indexOf(slowest))})`}
              </p>
            </div>
          </div>
          {avgOf("correct") > 0 && avgOf("wrong") > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 rounded-2xl bg-muted/60 px-4 py-2.5 text-sm">
              <span>
                {t.avgRight}: <b className="tabular-nums">{shortDuration(avgOf("correct"), locale)}</b>
              </span>
              <span>
                {t.avgWrong}: <b className="tabular-nums">{shortDuration(avgOf("wrong"), locale)}</b>
              </span>
            </p>
          )}
          <h2 className="mt-5 text-sm font-semibold text-muted-foreground">{t.perQuestionTime}</h2>
          {qs.length <= 20 ? (
            // Short papers: one labelled row per question — its type, and for blanks the time per blank.
            <ul className="mt-2 flex flex-col gap-2">
              {qs.map((q, i) => {
                const o = outcomes[i];
                const n = answersIn(q);
                return (
                  <li key={q.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-2 text-xs">
                    <span className="font-semibold tabular-nums text-muted-foreground">#{no(i)}</span>
                    <span className="min-w-0">
                      <span className="mb-1 block truncate text-muted-foreground">
                        {typeName(q.type)}
                        {n > 1 && ` · ${t.answersN.replace("{n}", formatNumber(n, locale))}`}
                      </span>
                      <span className="block h-2.5 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full", o === "correct" ? "bg-success" : o === "wrong" ? "bg-danger" : o === "partial" ? "bg-warning" : o === "skipped" ? "bg-border" : "bg-accent")}
                          style={{ width: `${Math.max(3, Math.round((q.timeSpentMs / maxTime) * 100))}%` }}
                        />
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="block font-semibold">{shortDuration(q.timeSpentMs, locale)}</span>
                      {n > 1 && q.timeSpentMs > 0 && <span className="block text-muted-foreground">{t.perAnswer.replace("{t}", shortDuration(q.timeSpentMs / n, locale))}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
          <div className="mt-2 flex h-36 items-end gap-[3px]" role="img" aria-label={t.perQuestionTime}>
            {qs.map((q, i) => {
              const h = Math.max(4, Math.round((q.timeSpentMs / maxTime) * 100));
              const o = outcomes[i];
              return (
                <div key={q.id} className="group relative flex h-full flex-1 items-end" title={`#${no(i)} · ${typeName(q.type)} · ${humanDuration(q.timeSpentMs, locale)}`}>
                  <div
                    className={cn(
                      "w-full rounded-t-md transition-opacity group-hover:opacity-80",
                      o === "correct" ? "bg-success" : o === "wrong" ? "bg-danger" : o === "partial" ? "bg-warning" : o === "skipped" ? "bg-border" : "bg-accent",
                    )}
                    style={{ height: `${h}%` }}
                  />
                </div>
              );
            })}
          </div>
          )}
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded bg-success" /> {t.correctCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded bg-danger" /> {t.wrongCount}
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-2.5 rounded bg-border" /> {t.skippedCount}
            </span>
          </div>
        </section>
  );

  const performance = (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {lost.length > 0 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <BookOpen className="size-5 text-primary" /> {X.chapters.title}
              </h2>
              <ul className="mt-2 flex flex-col divide-y divide-border">
                {lost.slice(0, 8).map(([id, c]) => {
                  const p = Math.round((c.got / c.max) * 100);
                  return (
                    <li key={id} className="flex items-center gap-3 py-2.5">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2 text-sm">
                          <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                          <b className="shrink-0 tabular-nums text-danger">−{num(c.max - c.got)}</b>
                        </span>
                        {manySubjects && c.name !== c.subject && <span className="block truncate text-xs text-muted-foreground">{c.subject}</span>}
                        <span className="mt-1.5 flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-foreground/70" style={{ width: `${p}%` }} />
                          </span>
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {num(c.got)}/{num(c.max)}
                          </span>
                        </span>
                      </span>
                      <Link href={c.to} className="inline-flex h-11 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-foreground/10">
                        {X.chapters.practise}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Target className="size-5 text-primary" /> {t.marksTitle}
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {(
                [
                  [t.marksGot, `${num(attempt.totalScore)}/${num(attempt.maxScore)}`],
                  [t.marksLost, num(attempt.maxScore - attempt.totalScore)],
                  [t.answered, `${num(attempted + pending)}/${num(attempted + pending + skipped)}`],
                  [t.accuracy, `${num(accuracy)}%`],
                ] as const
              ).map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-muted/70 px-3.5 py-2.5">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {(extras.rank || extras.avgPct !== null) && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <TrendingUp className="size-5 text-primary" /> {extras.rank ? t.percentile : t.compare}
              </h2>
              {extras.rank && (
                <p className="mt-2 flex items-baseline gap-2.5">
                  <span className="font-display text-4xl">{num(extras.rank.percentile)}</span>
                  <span className="text-sm text-muted-foreground">
                    {num(Math.max(0, extras.rank.of - extras.rank.rank))} {t.betterThan}
                  </span>
                </p>
              )}
              {extras.avgPct !== null && (
                <ul className="mt-4 flex flex-col gap-3">
                  {(
                    [
                      [t.you, pct, "bg-primary"],
                      [t.avgScore, extras.avgPct, "bg-foreground/35"],
                      ...(extras.bestPct !== null ? [[t.highestScore, extras.bestPct, "bg-success"] as const] : []),
                    ] as const
                  ).map(([label, v, c]) => (
                    <li key={label} className="text-sm">
                      <span className="mb-1 flex justify-between">
                        {label} <b className="tabular-nums">{num(v)}%</b>
                      </span>
                      <span className="block h-2 overflow-hidden rounded-full bg-muted">
                        <span className={cn("block h-full rounded-full", c)} style={{ width: `${Math.max(0, Math.min(100, v))}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {topics.size > 1 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-bold">{t.byTopic}</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[20rem] text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="py-1.5 pr-2 font-medium">{t.topic}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t.correctCount}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t.marks}</th>
                      <th className="py-1.5 pl-2 text-right font-medium">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...topics.entries()]
                      .sort((a, b) => a[1].got / (a[1].max || 1) - b[1].got / (b[1].max || 1))
                      .map(([name, v]) => {
                        const p = v.max > 0 ? Math.round((v.got / v.max) * 100) : 0;
                        return (
                          <tr key={name} className="border-t border-border">
                            <td className="py-2 pr-2">{name}</td>
                            <td className="px-2 py-2 text-right tabular-nums">
                              {formatNumber(v.right, locale)}/{formatNumber(v.n, locale)}
                            </td>
                            <td className="px-2 py-2 text-right tabular-nums">
                              {formatNumber(Math.round(v.got * 100) / 100, locale)}/{formatNumber(v.max, locale)}
                            </td>
                            <td className={cn("py-2 pl-2 text-right font-semibold tabular-nums", p >= 80 ? "text-success" : p >= 50 ? "" : "text-danger")}>{formatNumber(p, locale)}%</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{t.byTopicHint}</p>
            </section>
          )}

          {types.size > 1 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-bold">{t.byType}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {[...types.entries()].map(([type, v]) => {
                  const p = v.max > 0 ? Math.round((v.got / v.max) * 100) : 0;
                  return (
                    <li key={type}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>
                          {t.types[type as keyof typeof t.types] ?? type} <span className="text-muted-foreground">({formatNumber(v.n, locale)})</span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatNumber(p, locale)}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full rounded-full", p >= 80 ? "bg-success" : p >= 50 ? "bg-primary" : "bg-warning")} style={{ width: `${p}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {extras.leaders.length > 0 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
                <Crown className="size-5 text-accent" /> {t.leaderboard}
              </h2>
              <ol className="flex flex-col gap-1.5">
                {extras.leaders.map((l) => (
                  <li key={l.userId} className={cn("flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm", l.userId === extras.userId && "bg-secondary")}>
                    <span className="w-6 text-center font-semibold">
                      {l.rank <= 3 ? <Medal className={cn("mx-auto size-4", l.rank === 1 ? "text-accent" : l.rank === 2 ? "text-muted-foreground" : "text-warning")} /> : formatNumber(l.rank, locale)}
                    </span>
                    <UserAvatar name={l.name} image={l.image} className="size-7 text-xs" />
                    <span className="min-w-0 flex-1 truncate">{l.userId === extras.userId ? t.you : l.name}</span>
                    <span className="font-semibold tabular-nums">{formatNumber(l.score, locale)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(easyMissed.length > 0 || hardRight.length > 0) && (
            <section className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              {(
                [
                  [t.easyMissed, t.easyMissedText, easyMissed, "bg-danger-soft text-danger"],
                  [t.hardRight, t.hardRightText, hardRight, "bg-success-soft text-success"],
                ] as const
              ).map(([title, text, list, tone]) =>
                list.length ? (
                  <div key={title}>
                    <h2 className="text-lg font-bold">{title}</h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {list.map((i) => (
                        <li key={i} className={cn("rounded-full px-3 py-1 text-sm font-semibold", tone)}>
                          {t.question} {no(i)} · {t.othersRight.replace("{p}", num(extras.rates[qs[i].id]))}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </section>
          )}

          {extras.userId && wrong + partial + skipped > 0 && (
            <section className="rounded-3xl bg-card p-5 shadow-soft sm:p-6">
              <h2 className="text-lg font-bold">{t.nextSteps}</h2>
              <ul className="mt-2 flex flex-col">
                {(
                  [
                    ["/dashboard/review", <Repeat key="r" className="size-5" />, t.reviseWrong, t.reviseWrongText],
                    ["/exams/practice", <Shuffle key="p" className="size-5" />, t.practiceMore, t.practiceMoreText],
                  ] as const
                ).map(([to, icon, title, text]) => (
                  <li key={to}>
                    <Link href={href(locale, to)} className="-mx-2 flex items-center gap-3 rounded-2xl p-2 transition hover:bg-muted">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">{icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{title}</span>
                        <span className="block text-sm text-muted-foreground">{text}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
  );

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pb-4 pt-0 sm:gap-6 sm:py-8">
      {/* -------- score hero */}
      <section data-result-card className="hero-pattern overflow-hidden rounded-3xl p-4 text-white sm:p-8">
        {/* Phones: ring and title side by side; facts as a compact row of tiles; actions in one row. */}
        <div className="flex items-center gap-4 sm:gap-6">
          <Ring pct={pct} color={grading ? "rgb(255 255 255 / 0.5)" : tone}>
            <div>
              <p className="font-display text-2xl leading-none sm:text-4xl">{formatNumber(pct, locale)}%</p>
              <p className="mt-0.5 text-[11px] text-white/70 sm:mt-1 sm:text-xs">
                {formatNumber(attempt.totalScore, locale)}/{formatNumber(attempt.maxScore, locale)}
              </p>
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/65 sm:text-sm">{t.result}</p>
            <h1 className="mt-0.5 line-clamp-3 text-[1.05rem] font-bold leading-snug sm:text-3xl">{exam.title}</h1>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-semibold sm:text-xl" style={{ color: grading ? undefined : tone }}>
              {grading ? <Hourglass className="size-4 sm:size-5" /> : <Award className="size-4 sm:size-5" />} {verdict}
            </p>
          </div>
        </div>
        <dl className={cn("mt-4 grid gap-2", extras.rank ? "grid-cols-3" : "grid-cols-2")}>
          <div className="rounded-2xl bg-white/10 px-3 py-2">
            <dt className="flex items-center gap-1 text-[11px] text-white/65">
              <Clock className="size-3.5" /> {t.timeTaken}
            </dt>
            <dd className="mt-0.5 truncate text-sm font-semibold">{shortDuration(timeTaken, locale)}</dd>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2">
            <dt className="flex items-center gap-1 text-[11px] text-white/65">
              <Target className="size-3.5" /> {t.accuracy}
            </dt>
            <dd className="mt-0.5 text-sm font-semibold">{formatNumber(accuracy, locale)}%</dd>
          </div>
          {extras.rank && (
            <div className="rounded-2xl bg-accent/90 px-3 py-2 text-on-accent">
              <dt className="flex items-center gap-1 text-[11px] opacity-80">
                <Trophy className="size-3.5" /> {t.rank}
              </dt>
              <dd className="mt-0.5 text-sm font-semibold">
                {formatNumber(extras.rank.rank, locale)}/{formatNumber(extras.rank.of, locale)}
              </dd>
            </div>
          )}
        </dl>
        {passed !== null && (
          <p className={cn("mt-2 flex items-center justify-center gap-1.5 rounded-2xl px-3 py-2 text-sm font-semibold", passed ? "bg-success/90" : "bg-danger/90")}>
            {passed ? t.passed : t.failed} · {t.passMark} {formatNumber(exam.passMarks!, locale)}
          </p>
        )}
        <div className="mt-4">
              <ResultActions
                shareText={`${exam.title} — ${formatNumber(attempt.totalScore, locale)}/${formatNumber(attempt.maxScore, locale)} (${formatNumber(pct, locale)}%)`}
                shareUrl={extras.shareUrl}
                retakeHref={extras.retakeHref}
                labels={{ share: t.shareResult, pdf: L.button, retake: t.retake, copied: t.copied, download: t.dl.download, image: t.dl.image, imageHint: t.dl.imageHint, pdfHint: t.dl.pdfHint, print: t.dl.print }}
                extra={
                  mine && (!grading || incomplete) ? (
                    <RemoveResultButton
                      id={attempt.id}
                      title={exam.title}
                      back={extras.listHref ?? href(locale, "/dashboard/results")}
                      T={D}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/25 transition hover:bg-danger hover:ring-danger"
                    />
                  ) : null
                }
                pdfName={`${L.result} - ${exam.title}${extras.candidate ? ` - ${extras.candidate.name}` : ""}`}
                pdf={
                  <ResultPdf
                    locale={locale}
                    L={L}
                    url={extras.url}
                    candidate={extras.candidate}
                    exam={exam}
                    attempt={attempt}
                    pct={pct}
                    gradeLabel={verdict}
                    accuracy={accuracy}
                    timeMs={timeTaken}
                    rank={extras.rank}
                    counts={{ correct, wrong, skipped, partial, pending }}
                    questions={qs.map((q, i) => ({ ...q, outcome: outcomes[i] }))}
                    typeNames={t.types}
                  />
                }
              />
        </div>
        {qs.length > 0 && (
          <div className="mt-4 sm:mt-6">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${t.correctCount} ${correct}, ${t.wrongCount} ${wrong + partial}, ${t.skippedCount} ${skipped}`}>
              {[
                [correct, "bg-success"],
                [partial, "bg-warning"],
                [wrong, "bg-danger"],
                [pending, "bg-white/50"],
                [skipped, "bg-white/20"],
              ].map(([n, c], i) => (Number(n) > 0 ? <span key={i} className={cn("h-full border-r border-black/20 last:border-0", c as string)} style={{ width: `${(Number(n) / qs.length) * 100}%` }} /> : null))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-success" /> {t.correctCount} {formatNumber(correct, locale)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-danger" /> {t.wrongCount} {formatNumber(wrong + partial, locale)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-white/30" /> {t.skippedCount} {formatNumber(skipped, locale)}
              </span>
              {pending > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-white/60" /> {X.pending} {formatNumber(pending, locale)}
                </span>
              )}
            </div>
          </div>
        )}
        {grading && !(unpaid && mine && extras.mark) && (
          <p className="mt-6 flex items-center gap-2 rounded-2xl bg-white/10 p-3 text-sm">
            <Hourglass className="size-4 shrink-0" /> {unpaid ? creditText(locale).waitTitle.replace("{n}", formatNumber(unpaid, locale)) : incomplete ? t.incompleteNote.replace("{n}", formatNumber(waiting, locale)) : t.grading}
          </p>
        )}
      </section>

      {unpaid > 0 && mine && extras.mark && <MarkNow attemptId={attempt.id} answers={unpaid} lang={locale} {...extras.mark} own={extras.own} />}
      {attempt.ownAi && (
        <p className="flex items-start gap-2.5 rounded-3xl bg-card p-4 text-sm leading-relaxed shadow-soft sm:p-5" data-own-marked>
          <Sparkles className="mt-0.5 size-5 shrink-0" /> {creditText(locale).ownMarked}
        </p>
      )}

      {extras.before && !grading && (
        <section className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft sm:flex-row sm:items-center sm:p-5">
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <TrendingUp className="size-5 shrink-0 text-primary" /> {X.again.title}
            </h2>
            <p className={cn("mt-1 text-sm font-medium", pct > beforePct ? "text-success" : pct < beforePct ? "text-danger" : "text-muted-foreground")}>
              {(pct > beforePct ? X.again.up : pct < beforePct ? X.again.down : X.again.same).replace("{b}", `${num(beforePct)}%`).replace("{a}", `${num(pct)}%`).replace("{d}", `${num(Math.abs(pct - beforePct))}%`)}
            </p>
            <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {extras.before.right !== null && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">{X.again.right}</dt>
                  <dd className="tabular-nums">
                    {num(extras.before.right)} → <b>{num(outcomes.filter((o) => o === "correct").length)}</b>
                  </dd>
                </div>
              )}
              {extras.before.timeMs > 0 && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">{X.again.time}</dt>
                  <dd className="tabular-nums">
                    {shortDuration(extras.before.timeMs, locale)} → <b>{shortDuration(timeTaken, locale)}</b>
                  </dd>
                </div>
              )}
            </dl>
          </div>
          <Link href={href(locale, `/exams/attempt/${extras.before.id}`)} className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold transition hover:bg-foreground/10">
            {X.again.open} <ChevronRight className="size-4" />
          </Link>
        </section>
      )}

      {/* -------- counts */}
      <section className="grid grid-cols-4 gap-2 sm:gap-3">
        {stat(<CheckCircle2 className="size-5" />, formatNumber(correct, locale), t.correctCount, "bg-success-soft text-success")}
        {stat(<XCircle className="size-5" />, formatNumber(wrong + partial, locale), t.wrongCount, "bg-danger-soft text-danger")}
        {stat(<CircleDashed className="size-5" />, formatNumber(skipped, locale), t.skippedCount, "bg-muted text-muted-foreground")}
        {pending > 0
          ? stat(<Hourglass className="size-5" />, formatNumber(pending, locale), X.pending, "bg-warning-soft text-warning")
          : negativeLost > 0
          ? stat(<MinusCircle className="size-5" />, `−${formatNumber(Math.round(negativeLost * 100) / 100, locale)}`, t.negativeLost, "bg-warning-soft text-warning")
          : stat(<Gauge className="size-5" />, shortDuration(avgTime, locale), multi ? t.avgPerAnswer : t.avgPerQuestion, "tint-blue")}
      </section>

      <Segments
        barClass="lg:top-(--header-h)"
        label={t.resultParts}
        items={[
          { id: "review", label: t.review, panel: <ResultReview items={items} locale={locale} t={t} x={X} loginHref={extras.loginHref} /> },
          { id: "time", label: t.tabTime, panel: time },
          { id: "performance", label: t.performance, panel: performance },
        ]}
      />
    </div>
  );
}
