import { ArrowRight, CalendarClock, Hourglass, Layers, Repeat, Scale, Shuffle, Target, TrendingDown, TrendingUp, Zap } from "@/components/icons";
import type { ReactNode } from "react";

import type { ToolCredits } from "@/components/credits/credit-line";
import { PdfButton, PdfShell } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";
import type { TopicDetail } from "@/lib/coach";
import { insights, levelOf, MIN_ANSWERS, topicMap, urgent, type CoachExtras, type CoachStats, type Insight, type Ready, type Split } from "@/lib/coach/rules";
import { coachText } from "@/lib/i18n/coach";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { duration } from "@/lib/i18n/planner";
import { cn, href } from "@/lib/utils";

import { CoachPlanCard, type Advice } from "./plan";
import { TopicMap } from "./topic-map";

export type CoachReport = { tasks: { now: [number, number]; before: [number, number] }; focus: { now: number; before: number } };

const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-6";

/** The coach's page: today's one job, the state at a glance, the plan, the map, then the finer figures. `details` marks the guest's sample. */
export function CoachView({ lang, stats, extras, ready, report, goal, advice, credits, enough, details }: { lang: Locale; stats: CoachStats; extras: CoachExtras; ready: Ready[]; report: CoachReport; goal: { left: number | null }; advice: Advice | null; credits: ToolCredits | null; enough: boolean; details?: Record<string, TopicDetail> }) {
  const T = coachText(lang);
  const t = getDict(lang);
  const X = t.study.coach.x;
  const sample = !!details;
  const num = (x: number) => formatNumber(x, lang);
  const pct = (x: number) => `${num(Math.round(x * 100))}%`;
  const typeNames = t.exams.types as Record<string, string>;
  const levels = t.quiz.levels as Record<string, string>;
  const practice = (subjectId?: string, chapterId?: string | null) => href(lang, `/exams/practice${sample || !subjectId ? "" : `?subject=${subjectId}${chapterId ? `&chapter=${chapterId}` : ""}`}`);

  const u = urgent(stats, extras);
  const job = {
    due: () => ({ text: T.urgent.due.text.replace("{n}", num(extras.due)), go: T.urgent.due.go, to: href(lang, "/dashboard/review") }),
    weak: () => {
      const w = u as Extract<typeof u, { kind: "weak" }>;
      return { text: T.urgent.weak.text.replace("{topic}", w.topic).replace("{pct}", pct(w.pct)), go: T.urgent.weak.go, to: practice(w.subjectId, w.chapterId) };
    },
    start: () => ({ ...T.urgent.start, to: practice() }),
    more: () => ({ ...T.urgent.more, to: practice() }),
    keep: () => ({ ...T.urgent.keep, to: href(lang, "/exams") }),
  }[u.kind]();

  const change = stats.recentPct !== null && stats.earlierPct !== null ? stats.recentPct - stats.earlierPct : null;
  const finding = (f: Insight): { icon: ReactNode; text: string; to?: string; tone: string } => {
    switch (f.kind) {
      case "up":
      case "down":
        return { icon: f.kind === "up" ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />, text: X[f.kind].replace("{now}", pct(f.now)).replace("{before}", pct(f.before)), tone: f.kind === "up" ? "tint-green" : "tint-rose" };
      case "rushing":
        return { icon: <Zap className="size-4" />, text: X.rushing.replace("{topic}", f.topic).replace("{sec}", num(f.sec)).replace("{pct}", pct(f.pct)), to: practice(f.subjectId, f.chapterId), tone: "tint-amber" };
      case "slow":
        return { icon: <Hourglass className="size-4" />, text: X.slow.replace("{topic}", f.topic).replace("{sec}", num(f.sec)), tone: "tint-amber" };
      case "hardGap":
        return { icon: <Scale className="size-4" />, text: X.hardGap.replace("{easy}", pct(f.easy)).replace("{hard}", pct(f.hard)), to: practice(), tone: "tint-violet" };
      case "type":
        return { icon: <Layers className="size-4" />, text: X.type.replace("{type}", typeNames[f.type] ?? f.type).replace("{pct}", pct(f.pct)), to: practice(), tone: "tint-blue" };
      case "guessing":
        return { icon: <Shuffle className="size-4" />, text: X.guessing.replace("{pct}", pct(f.pct)), tone: "tint-blue" };
      case "little":
        return { icon: <CalendarClock className="size-4" />, text: X.little.replace("{n}", num(f.n)), to: href(lang, "/study/planner"), tone: "tint-teal" };
      case "due":
        return { icon: <Repeat className="size-4" />, text: X.due.replace("{n}", num(f.n)), to: href(lang, "/dashboard/review"), tone: "tint-rose" };
    }
  };
  // The change of the last weeks is told at the top, and revision too when it is today's job.
  const found = insights(stats, extras).filter((f) => f.kind !== "up" && f.kind !== "down" && !(f.kind === "due" && u.kind === "due"));

  const bars = (title: string, rows: Split[], name: (k: string) => string) =>
    rows.length === 0 ? null : (
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">{title}</h3>
        <ul className="mt-2 flex flex-col gap-2.5">
          {rows.map((r) => (
            <li key={r.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="truncate">{name(r.key)}</span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-semibold">{pct(r.pct)}</span> <span className="text-xs text-muted-foreground">{T.answers.replace("{n}", num(r.answered))}</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-foreground" style={{ width: `${Math.max(2, Math.round(r.pct * 100))}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </div>
    );

  const sum = ready.reduce((a, r) => ({ c: a.c + r.chapters, t: a.t + r.tried }), { c: 0, t: 0 });
  const rest = sum.c - sum.t;
  const weeksLeft = goal.left !== null && goal.left > 6 ? goal.left / 7 : null;
  const R = T.report;
  const rows: [string, string, string][] = [
    [R.answers, num(extras.week[0]?.answered ?? 0), num(extras.week[1]?.answered ?? 0)],
    [R.marks, extras.week[0]?.pct == null ? R.none : pct(extras.week[0].pct), extras.week[1]?.pct == null ? R.none : pct(extras.week[1].pct)],
    ...(report.tasks.now[1] + report.tasks.before[1] > 0 ? [[R.tasks, `${num(report.tasks.now[0])}/${num(report.tasks.now[1])}`, `${num(report.tasks.before[0])}/${num(report.tasks.before[1])}`] as [string, string, string]] : []),
    ...(report.focus.now + report.focus.before > 0 ? [[R.time, duration(report.focus.now, lang), duration(report.focus.before, lang)] as [string, string, string]] : []),
  ];
  const cell = { padding: "6px 8px", borderBottom: "1px solid #ddd", textAlign: "left" as const };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start lg:gap-6" data-coach>
      <div className="flex min-w-0 flex-col gap-4">
        <section className="matte flex flex-col gap-4 rounded-3xl p-5 text-white shadow-soft sm:flex-row sm:items-center sm:p-6" data-urgent={u.kind}>
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-sm font-medium text-white/70">
              <Target className="size-4" /> {T.urgent.title}
            </h2>
            <p className="mt-1.5 break-words text-lg font-semibold leading-snug">{job.text}</p>
          </div>
          <Link href={job.to} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black">
            {job.go} <ArrowRight className="size-4" />
          </Link>
        </section>

        {stats.answered > 0 && (
          <section className={card} data-state>
            <div className="grid grid-cols-2 divide-x divide-border">
              <div className="pr-4">
                <p className="text-sm text-muted-foreground">{T.overall}</p>
                <p className="mt-0.5 text-3xl font-bold tabular-nums">{stats.pct === null ? R.none : pct(stats.pct)}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{T.last90.replace("{n}", num(stats.answered))}</p>
              </div>
              <div className="pl-4">
                <p className="text-sm text-muted-foreground">{T.now14}</p>
                <p className="mt-0.5 text-3xl font-bold tabular-nums">{stats.recentPct === null ? R.none : pct(stats.recentPct)}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {change === null ? (
                    T.noBefore
                  ) : (
                    <>
                      <span className={cn("inline-flex items-center gap-1 font-semibold", change >= 0.02 ? "text-success" : change <= -0.02 ? "text-danger" : "text-foreground")}>
                        {change >= 0.02 ? <TrendingUp className="size-4" /> : change <= -0.02 ? <TrendingDown className="size-4" /> : null}
                        {change >= 0.02 ? T.up.replace("{p}", pct(change)) : change <= -0.02 ? T.down.replace("{p}", pct(-change)) : T.same}
                      </span>{" "}
                      {T.before14.replace("{p}", pct(stats.earlierPct!))}
                    </>
                  )}
                </p>
              </div>
            </div>
            {stats.answered < MIN_ANSWERS * 5 && <p className="mt-3 rounded-2xl bg-muted/60 px-4 py-3 text-sm">{T.little}</p>}
          </section>
        )}

        <CoachPlanCard lang={lang} saved={advice} credits={credits} enough={enough} errors={t.study.coach.errors} sample={sample} />
        {stats.topics.length > 0 && <TopicMap lang={lang} topics={stats.topics} types={typeNames} sample={details} />}

        {found.length > 0 && (
          <section className={card} data-findings>
            <h2 className="text-base font-semibold">{X.findings}</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {found.map((f) => {
                const c = finding(f);
                return (
                  <li key={f.kind} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.tone)}>{c.icon}</span>
                    <p className="min-w-0 flex-1 self-center text-sm leading-relaxed">{c.text}</p>
                    {c.to && (
                      <Link href={c.to} aria-label={X.open} className="grid size-11 shrink-0 place-items-center rounded-full bg-card shadow-soft hover:bg-muted">
                        <ArrowRight className="size-4" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <section className={card} data-ready>
          <h2 className="text-base font-semibold">{T.ready.title}</h2>
          {goal.left !== null && goal.left >= 0 ? (
            <p className="mt-1 text-2xl font-bold">{T.ready.left.replace("{n}", num(goal.left))}</p>
          ) : (
            <Link href={href(lang, "/study/planner")} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline underline-offset-4">
              {T.ready.noDate}
            </Link>
          )}
          {ready.length > 0 ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {T.ready.all.replace("{c}", num(sum.c)).replace("{t}", num(sum.t))}
                {weeksLeft && rest > 0 ? `. ${T.ready.pace.replace("{n}", num(rest)).replace("{w}", num(Math.max(1, Math.ceil(rest / weeksLeft))))}` : ""}
              </p>
              <ul className="mt-3 flex flex-col gap-3">
                {ready.map((r) => (
                  <li key={r.subjectId} className="text-sm">
                    <p className="font-medium">{r.subject}</p>
                    <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
                      <span className="bg-success" style={{ width: `${(r.strong / Math.max(1, r.chapters)) * 100}%` }} />
                      <span className="bg-foreground/40" style={{ width: `${((r.tried - r.strong) / Math.max(1, r.chapters)) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{T.ready.line.replace("{c}", num(r.chapters)).replace("{t}", num(r.tried)).replace("{s}", num(r.strong))}</p>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              {T.ready.noClass}{" "}
              <Link href={href(lang, "/account")} className="font-semibold text-foreground underline underline-offset-4">
                {T.ready.setClass}
              </Link>
            </p>
          )}
        </section>

        {stats.answered > 0 && (
          <section className={card} data-week-report>
            <h2 className="text-base font-semibold">{R.title}</h2>
            <dl className="mt-2 divide-y divide-border">
              {rows.map(([name, now, before]) => (
                <div key={name} className="flex items-baseline justify-between gap-3 py-2.5">
                  <dt className="text-sm">
                    {name}
                    <span className="block text-xs text-muted-foreground">{R.last.replace("{v}", before)}</span>
                  </dt>
                  <dd className="text-lg font-bold tabular-nums">{now}</dd>
                </div>
              ))}
            </dl>
            <PdfButton filename={T.printTitle} label={T.print} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-muted px-4 text-sm font-semibold hover:bg-border/70">
              <PdfShell kind={T.printTitle} footer="nirdeshona.com">
                <h2>
                  {T.overall}: {stats.pct === null ? R.none : pct(stats.pct)}
                </h2>
                <p>{T.last90.replace("{n}", num(stats.answered))}</p>
                <h3>{R.title}</h3>
                <ul>
                  {rows.map(([name, now, before]) => (
                    <li key={name}>
                      {name}: <b>{now}</b> ({R.last.replace("{v}", before)})
                    </li>
                  ))}
                </ul>
                <h3>{T.map.title}</h3>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <tbody>
                    {topicMap(stats.topics).flatMap((g) =>
                      g.topics.map((x) => (
                        <tr key={x.key}>
                          <td style={cell}>{g.subject}</td>
                          <td style={cell}>{x.chapter ?? ""}</td>
                          <td style={cell}>{T.level[levelOf(x)]}</td>
                          <td style={cell}>{pct(x.pct)}</td>
                          <td style={cell}>{T.answers.replace("{n}", num(x.answered))}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </PdfShell>
            </PdfButton>
          </section>
        )}

        {stats.answered > 0 && (
          <section className={cn(card, "flex flex-col gap-5")}>
            <h2 className="text-base font-semibold">{T.details}</h2>
            {bars(X.byDifficulty, extras.byDifficulty, (k) => levels[k] ?? k)}
            {bars(X.byType, extras.byType, (k) => typeNames[k] ?? k)}
            {bars(T.hours.title, extras.byHour.filter((h) => h.answered >= MIN_ANSWERS), (k) => T.hours[k] ?? k)}
          </section>
        )}

        {extras.weeks.length > 1 && (
          <section className={card} data-weeks>
            <h2 className="text-base font-semibold">{X.weeks}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{X.weeksHint}</p>
            <ol className="mt-3 flex items-end gap-1.5">
              {extras.weeks.map((w) => (
                <li key={w.week} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-[11px] tabular-nums text-muted-foreground" title={formatDate(w.week, lang)}>
                  <span>{num(w.answered)}</span>
                  <span className="w-full rounded-t-lg bg-foreground" style={{ height: `${Math.max(4, Math.round((w.pct ?? 0) * 80))}px` }} aria-hidden />
                  <span>{w.pct === null ? R.none : pct(w.pct)}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {extras.recent.length > 0 && (
          <section className={card}>
            <h2 className="text-base font-semibold">{X.recent}</h2>
            <ul className="mt-1 flex flex-col divide-y divide-border">
              {extras.recent.map((r) => (
                <li key={r.id}>
                  <Link href={href(lang, `/exams/attempt/${r.id}`)} className="flex min-h-14 items-center gap-3 py-2.5 hover:opacity-80">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{r.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {formatDate(r.at, lang)}
                        {r.custom ? `, ${X.ownQuiz}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{pct(r.pct)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="px-2 text-xs leading-relaxed text-muted-foreground">{T.useful}</p>
      </div>
    </div>
  );
}
