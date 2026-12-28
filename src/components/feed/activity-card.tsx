"use client";

import ReactMarkdown from "react-markdown";
import { useEffect, useRef, useState } from "react";

import { InlineText } from "@/components/content/math";
import { MATH_PARTS, MD_MATH } from "@/components/content/md-math";
import { CourseCover } from "@/components/course/course-cover";
import { JoinButton } from "@/components/forum/group-parts";
import { ChartNoAxesColumn, CheckCircle2, ChevronRight, ClipboardCheck, Clock, GraduationCap, Hourglass, ListChecks, Loader2, PlayCircle, Quote as QuoteIcon, Radio, Repeat, Target, ThumbsDown, UserRoundPen, Users, UsersRound, XCircle, type LucideIcon } from "@/components/icons";
import Link from "@/components/ui/link";
import { optionLetter } from "@/lib/exam/labels";
import { TUNABLE_KINDS, type Activity, type ActivityWhy, type ExamInfo, type QuoteInfo } from "@/lib/feed/activity-rules";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";

import { authorHref, quoteHref } from "@/components/quotes/quote-item";
import { watchQuote } from "@/components/quotes/signals";

import { CardMenu, menuItem } from "./thread-card";

export type ActivityLabels = { A: Dict["feed"]["activity"]; groups: Dict["groups"] };

const fill = (s: string, v: Record<string, string | number | null>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

const ICON: Record<Activity["kind"], LucideIcon> = { class: UserRoundPen, continue: PlayCircle, question: Target, exam: ClipboardCheck, live: Radio, groups: UsersRound, course: GraduationCap, quote: QuoteIcon, week: ChartNoAxesColumn };

const go = "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-40";

/**
 * Something to do, between the posts of the community feed: a question answered on the spot, an
 * exam, groups to join, a course, unfinished work, the week so far. Every card says why it is here,
 * and its ⋯ turns that kind off.
 */
export function ActivityCard({ a, id, locale, L, onLess }: { a: Activity; id: string; locale: Locale; L: ActivityLabels; /** Left out: no ⋯ (home). */ onLess?: (kind: string) => void }) {
  const { A } = L;
  const Icon = ICON[a.kind];
  const why = "why" in a ? whyText(a.why, A) : null;
  const tunable = !!onLess && (TUNABLE_KINDS as readonly string[]).includes(a.kind);
  return (
    <article data-post={id} data-activity={a.kind} className="scroll-mt-24 rounded-2xl border border-border bg-card shadow-soft">
      <header className="flex items-center gap-3 px-4 pt-3.5">
        <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl bg-muted", a.kind === "live" && "bg-danger-soft text-danger")}>
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-bold leading-tight">{A[a.kind].title}</h3>
          {why && <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{why}</p>}
        </div>
        {tunable && (
          <div className="-mr-1.5 shrink-0">
            <CardMenu label={A.options}>
              {(close) => (
                <button type="button" role="menuitem" className={menuItem} onClick={() => (close(), onLess?.(a.kind))}>
                  <ThumbsDown className="size-4 shrink-0" /> {A.less}
                </button>
              )}
            </CardMenu>
          </div>
        )}
      </header>
      <div className="px-4 pb-4 pt-3">
        <Body a={a} locale={locale} L={L} />
      </div>
    </article>
  );
}

function whyText(w: ActivityWhy, A: ActivityLabels["A"]): string {
  if (w.code === "weak") return w.name ? fill(A.why.weak, { name: w.name }) : A.why.weakNone;
  return A.why[w.code];
}

function Body({ a, locale, L }: { a: Activity; locale: Locale; L: ActivityLabels }) {
  const { A } = L;
  const n = (v: number) => formatNumber(v, locale);
  switch (a.kind) {
    case "class":
      return (
        <>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{A.class.text}</p>
          <Link href={`/${locale}/welcome?edit&only=class&next=${encodeURIComponent(href(locale, "/community"))}`} className={cn(go, "mt-3")}>
            {A.class.go}
          </Link>
        </>
      );
    case "continue":
      return (
        <ul className="-mx-1 flex flex-col gap-1">
          {a.attempt && <Row icon={Hourglass} to={href(locale, `/exams/attempt/${a.attempt.id}`)} title={a.attempt.title} note={A.continue.exam} strong />}
          {a.course && <Row icon={PlayCircle} to={href(locale, a.course.path)} title={a.course.title} note={fill(A.continue.course, { n: n(a.course.pct) })} bar={a.course.pct} />}
          {a.due > 0 && <Row icon={Repeat} to={href(locale, "/dashboard/review")} title={fill(A.continue.review, { n: n(a.due) })} />}
        </ul>
      );
    case "question":
      return <Question a={a} locale={locale} A={A} />;
    case "exam":
    case "live":
      return <Exam e={a.exam} live={a.kind === "live"} locale={locale} A={A} />;
    case "groups":
      return (
        <>
          <ul className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {a.groups.map((g) => (
              <li key={g.id} className="flex w-44 shrink-0 snap-start flex-col items-center rounded-2xl bg-muted px-3 py-4 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.image ? <img src={g.image} alt="" className="size-14 rounded-2xl object-cover" /> : <span aria-hidden className="grid size-14 place-items-center rounded-2xl bg-card text-xl font-bold">{g.name.trim().charAt(0)}</span>}
                <Link href={href(locale, `/community/groups/${g.slug}`)} className="mt-2.5 line-clamp-2 min-h-10 text-sm font-semibold leading-snug hover:underline">
                  {g.name}
                </Link>
                <span className="mb-3 mt-1 text-xs text-muted-foreground">{g.members > 1 ? fill(A.groups.members, { n: n(g.members) }) : g.posts > 0 ? fill(A.groups.posts, { n: n(g.posts) }) : " "}</span>
                <JoinButton groupId={g.id} joined={false} locale={locale} G={L.groups} className="mt-auto w-full" />
              </li>
            ))}
          </ul>
          <Link href={href(locale, "/community/groups")} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold hover:underline">
            {A.groups.all} <ChevronRight className="size-4" />
          </Link>
        </>
      );
    case "course":
      return (
        <Link href={href(locale, a.course.path)} className="group flex gap-3.5">
          <CourseCover coverKey={a.course.coverKey} seed={a.course.slug} category={a.course.category} className="aspect-square w-24 shrink-0 self-start rounded-2xl sm:aspect-[16/10] sm:w-44" />
          <span className="flex min-w-0 flex-1 flex-col items-start" lang={a.course.locale}>
            <span className="line-clamp-2 text-[17px] font-bold leading-snug group-hover:underline">{a.course.title}</span>
            {a.course.subtitle && <span className="mt-1 line-clamp-2 text-sm leading-snug text-muted-foreground">{a.course.subtitle}</span>}
            <span className="mt-2 text-[13px] text-muted-foreground">
              {fill(A.course.lessons, { n: n(a.course.lessons) })}
              {a.course.access === "free" && <span className="ml-2 rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success">{A.course.free}</span>}
            </span>
          </span>
        </Link>
      );
    case "quote":
      return <Saying q={a.quote} locale={locale} A={A} />;
    case "week":
      return <Week a={a} locale={locale} A={A} />;
  }
}

function Saying({ q, locale, A }: { q: QuoteInfo; locale: Locale; A: ActivityLabels["A"] }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => watchQuote(box.current, q), [q]);
  return (
    <figure ref={box}>
      <Link href={quoteHref(locale, q)} className="block">
        <blockquote lang={q.locale} className="line-clamp-6 whitespace-pre-line font-display text-[1.15rem] leading-[1.75]">{q.text}</blockquote>
      </Link>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
        <span className="min-w-0">
          <Link href={authorHref(locale, q)} className="font-semibold hover:underline">
            {q.author}
          </Link>
          {q.source && <span className="block text-[13px] text-muted-foreground">{q.source}</span>}
        </span>
        <Link href={href(locale, "/quotes")} className="inline-flex items-center gap-1 font-semibold hover:underline">
          {A.quote.go} <ChevronRight className="size-4" />
        </Link>
      </figcaption>
    </figure>
  );
}

function Row({ icon: Icon, to, title, note, bar, strong }: { icon: LucideIcon; to: string; title: string; note?: string; bar?: number; strong?: boolean }) {
  return (
    <li>
      <Link href={to} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", strong ? "bg-foreground text-background hover:opacity-90" : "bg-muted hover:bg-foreground/[0.08]")}>
        <Icon className="size-5 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{title}</span>
          {note && <span className={cn("block text-[13px]", strong ? "opacity-80" : "text-muted-foreground")}>{note}</span>}
          {bar !== undefined && (
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-foreground/10">
              <span className="block h-full rounded-full bg-success" style={{ width: `${Math.max(3, bar)}%` }} />
            </span>
          )}
        </span>
        <ChevronRight className="size-4 shrink-0 opacity-60" />
      </Link>
    </li>
  );
}

function Exam({ e, live, locale, A }: { e: ExamInfo; live: boolean; locale: Locale; A: ActivityLabels["A"] }) {
  const n = (v: number) => formatNumber(v, locale);
  // The clock is read after mount only: the card may come from a cached page.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
  }, []);
  const running = live && now !== null && (!e.startsAt || Date.parse(e.startsAt) <= now);
  return (
    <>
      <Link href={href(locale, `/exams/${e.slug}`)} lang={e.locale} className="block text-[17px] font-bold leading-snug hover:underline">
        {e.title}
      </Link>
      {(e.level || e.subject) && <p className="mt-0.5 text-sm text-muted-foreground">{[e.level, e.subject].filter(Boolean).join(", ")}</p>}
      <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-4" /> {fill(A.exam.minutes, { n: n(e.minutes) })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ListChecks className="size-4" /> {fill(A.exam.questions, { n: n(e.questions) })}
        </span>
        {e.attempts > 2 && (
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" /> {fill(A.exam.taken, { n: n(e.attempts) })}
          </span>
        )}
      </p>
      <div className="mt-3.5 flex flex-wrap items-center gap-3">
        <Link href={href(locale, `/exams/${e.slug}`)} className={go}>
          {live ? A.live.go : A.exam.go}
        </Link>
        {live && (running ? <span className="text-sm font-semibold text-danger">{A.live.now}</span> : e.startsAt && <span className="text-sm font-semibold">{fill(A.live.starts, { t: formatDate(e.startsAt, locale, true) })}</span>)}
      </div>
    </>
  );
}

type Check = { correct: boolean; correctOptionIds: string[]; explanation: string | null; added?: boolean };

/** One tap answers: the server checks it and says why. */
function Question({ a, locale, A }: { a: Extract<Activity, { kind: "question" }>; locale: Locale; A: ActivityLabels["A"] }) {
  const { q } = a;
  const [pick, setPick] = useState<string | null>(null);
  const [res, setRes] = useState<Check | null>(null);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);

  async function answer(id: string) {
    if (busy.current || res) return;
    busy.current = true;
    setPick(id);
    setFailed(false);
    const r = await fetch("/api/feed/question", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: q.id, optionIds: [id] }) }).catch(() => null);
    const data = r?.ok ? ((await r.json().catch(() => null)) as Check | null) : null;
    busy.current = false;
    if (data) setRes(data);
    else {
      setPick(null);
      setFailed(true);
    }
  }

  return (
    <div lang={q.language}>
      {a.subject && <p className="mb-1 text-[13px] font-semibold text-muted-foreground">{a.subject}</p>}
      <div className="prose-nd max-w-none text-[17px] font-semibold leading-relaxed">
        <ReactMarkdown remarkPlugins={MD_MATH} components={MATH_PARTS}>
          {q.stem}
        </ReactMarkdown>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {q.options.map((o, k) => {
          const right = res?.correctOptionIds.includes(o.id);
          const wrong = !!res && pick === o.id && !right;
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={!!pick}
                onClick={() => void answer(o.id)}
                aria-pressed={pick === o.id}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-[15px] transition",
                  right ? "border-success bg-success/10" : wrong ? "border-danger bg-danger-soft" : pick === o.id ? "border-foreground bg-muted" : "border-border enabled:hover:bg-muted",
                )}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold">
                  {pick === o.id && !res ? <Loader2 className="size-3.5 animate-spin" /> : right ? <CheckCircle2 className="size-4 text-success" /> : wrong ? <XCircle className="size-4 text-danger" /> : optionLetter(k, q.language, locale)}
                </span>
                <span className="min-w-0 flex-1">
                  <InlineText text={o.text} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite">
        {failed && <p className="mt-3 text-sm text-danger">{A.question.failed}</p>}
        {res && (
          <div className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm">
            <p className={cn("font-semibold", res.correct ? "text-success" : "text-danger")}>{res.correct ? A.question.right : A.question.wrong}</p>
            {res.explanation && (
              <div className="prose-nd mt-1.5 max-w-none text-sm">
                <ReactMarkdown remarkPlugins={MD_MATH} components={MATH_PARTS}>
                  {res.explanation}
                </ReactMarkdown>
              </div>
            )}
            {res.added && <p className="mt-2 text-[13px] text-muted-foreground">{A.question.added}</p>}
            <Link href={href(locale, "/exams/practice")} className="mt-2 inline-flex items-center gap-1 font-semibold hover:underline">
              {A.question.more} <ChevronRight className="size-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function Week({ a, locale, A }: { a: Extract<Activity, { kind: "week" }>; locale: Locale; A: ActivityLabels["A"] }) {
  const n = (v: number) => formatNumber(v, locale);
  const max = Math.max(1, ...a.days.map((d) => d.n));
  return (
    <>
      <p className="text-[17px] font-bold leading-snug">{fill(A.week.answered, { n: n(a.answered) })}</p>
      {a.pct !== null && <p className="text-sm text-muted-foreground">{fill(A.week.pct, { n: n(a.pct) })}</p>}
      <ol className="mt-4 grid grid-cols-7 gap-2">
        {a.days.map((d) => (
          <li key={d.day} className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">{d.n ? n(d.n) : ""}</span>
            <span className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-muted">
              <span className="w-full rounded-lg bg-foreground/80" style={{ height: d.n ? `${Math.max(8, (d.n / max) * 100)}%` : 0 }} />
            </span>
            <span className="text-xs text-muted-foreground">{A.week.days[new Date(`${d.day}T00:00:00Z`).getUTCDay()]}</span>
          </li>
        ))}
      </ol>
      <Link href={href(locale, "/dashboard/results")} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold hover:underline">
        {A.week.go} <ChevronRight className="size-4" />
      </Link>
    </>
  );
}

