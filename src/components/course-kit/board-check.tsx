"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { CancelExam } from "@/components/exam/cancel-exam";
import { ArrowRight, BookOpen, Clock, Loader2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { packOwn, type Own } from "@/lib/course-kit/own-exam";
import type { PaperRow } from "@/lib/course-kit/papers";
import type { SetRow } from "@/lib/course-kit/sets";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { HALL } from "@/lib/i18n/hall";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";
import { useCourseMe } from "./me";

/** Asks the server for a paper and goes to it. `state`: what went wrong, in the learner's words. */
export function useStartPaper(locale: Locale) {
  const kit = useKit();
  const router = useRouter();
  const t = HALL[locale];
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const start = async (id: string, body: unknown) => {
    if (busy) return;
    setBusy(id);
    setErr(null);
    const r = await fetch(`${kit.api}/papers`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as { id?: string } | null) : null;
    if (j?.id) return router.push(`/${locale}${kit.path}/tests/hall?id=${j.id}`);
    setBusy(null);
    setErr(r?.status === 429 ? t.slow : t.net);
  };
  return { start, busy, err };
}

export type CheckLesson = { key: string; title: string; slug: string };
type CheckItem = { id: string; name: string; rows: SetRow[] };
const PACES = { board: 1, slow: 1.5, none: 0 } as const;
type PaceId = keyof typeof PACES;
const chip = (on: boolean) => cn("inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground/40");
const Row = ({ title, children }: { title: string; children: ReactNode }) => (
  <div role="group" aria-label={title}>
    <p className="mb-2 text-[15px] font-bold">{title}</p>
    <div className="flex flex-wrap gap-2">{children}</div>
  </div>
);

/**
 * A unit's check made of whole questions of the paper (lib/course-kit/papers.ts). Two ways in one touch (without a clock, or as in the exam
 * hall), and every choice open to the learner: which of the kept questions, how many, how long, when the results show. Below: what to go
 * over first, and the chapter's practice sets by level.
 */
export function BoardCheck({ unit, unitSlug, keyOf, name, marks: allMarks, minutes: allMinutes, mcq, bn, write, rounds, items, lessons, locale }: { unit: number; unitSlug: string; /** Where its results are kept. */ keyOf: string; name: string; marks: number; minutes: number; /** Its MCQ part, which can be taken alone. */ mcq?: { marks: number; minutes: number }; /** Its name is Bangla (HSC ICT's questions). */ bn?: boolean; write: boolean; /** The sets of each kept round. */ rounds: string[][]; items: CheckItem[]; lessons: CheckLesson[]; locale: Locale }) {
  const t = HALL[locale];
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  const base = `/${locale}${kit.path}`;
  const { me } = useCourseMe();
  const { start, busy, err } = useStartPaper(locale);
  const [rows, setRows] = useState<PaperRow[]>([]);
  const [pace, setPace] = useState<PaceId>("none");
  const [show, setShow] = useState<"end" | "each">("each");
  const [many, setMany] = useState(1);
  const [round, setRound] = useState<number | null>(null);
  const [alone, setAlone] = useState(false);
  const { marks, minutes } = alone && mcq ? mcq : { marks: allMarks, minutes: allMinutes };
  useEffect(() => {
    void fetch(`${kit.api}/papers?ref=${encodeURIComponent(keyOf)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ papers: PaperRow[] }>) : null))
      .then((j) => j && setRows(j.papers))
      .catch(() => {});
  }, [kit, keyOf]);
  const open = rows.find((r) => r.open);
  const done = rows.filter((r) => !r.open);
  const marked = done.filter((r) => r.marks > 0);
  const part = (r: PaperRow) => Math.round((r.score / r.marks) * 100);
  const best = marked.length ? Math.max(...marked.map(part)) : null;
  /** The best result of a kept question, from the papers that held it alone. */
  const bestOf = (k: number) => {
    const had = marked.filter((r) => r.slugs.every((s) => rounds[k].includes(s))).map(part);
    return had.length ? Math.max(...had) : null;
  };
  const modes = [
    { id: "practice", pace: "none" as const, show: "each" as const, icon: <BookOpen className="size-6" />, title: t.practice, text: t.practiceText },
    { id: "hall", pace: "board" as const, show: "end" as const, icon: <Clock className="size-6" />, title: t.hall, text: t.hallText.replace("{n}", n(minutes * many)) },
  ];
  const go = (id: string, p: PaceId, when: "end" | "each") => void start(id, { check: unit, timed: p !== "none", ...(p === "none" ? {} : { pace: PACES[p] }), show: when, many, ...(alone ? { mcq: true } : {}), ...(round === null ? {} : { round }) });
  const time = pace === "none" ? t.noTime : t.minutesN.replace("{n}", n(Math.ceil(minutes * many * PACES[pace])));
  const weak = lessons.flatMap((l) => {
    const m = me?.lessons[l.key];
    const p = m?.total ? Math.round((m.last / m.total) * 100) : null;
    return p !== null && p >= 80 ? [] : [{ ...l, p }];
  });
  const sets = items.flatMap((i) => i.rows);
  const tried = (r: SetRow) => me?.lessons[r.key];
  const wrong = sets.filter((r) => ((x) => !!x && x.total > 0 && x.last < x.total)(tried(r)));
  const own = (o: Pick<Own, "level" | "source">, each: number) => `${base}/tests/own?q=${encodeURIComponent(packOwn({ pick: Object.fromEntries(items.map((i) => [i.id, each])), minutes: null, show: "each", ...o }))}`;
  const levels = ([1, 2, 3] as const).map((l) => ({ l, all: sets.filter((r) => r.level === l) })).filter((x) => x.all.length);

  return (
    <div data-board-check className="flex flex-col gap-6">
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span lang={bn ? undefined : "en"} className="text-lg font-bold">{name}</span>
              <span className="text-sm text-muted-foreground">{t.marksN.replace("{n}", n(allMarks))}</span>
            </p>
            {write && <p className="mt-1 text-[15px] leading-relaxed">{t.checkWrite}</p>}
            {mcq && <p className="mt-1 text-[15px] leading-relaxed">{t.checkMcq.replace("{m}", n(mcq.marks))}</p>}
          </div>
          {best !== null && (
            <p className={cn("shrink-0 rounded-2xl px-3 py-2 text-center", best >= 60 ? "bg-success-soft text-success" : "bg-warning-soft")}>
              <span className="block text-lg font-bold leading-none tabular-nums">{n(best)}%</span>
              <span className="mt-1 block text-xs font-semibold">{t.best}</span>
            </p>
          )}
        </div>
        {open && (
          <div className="mt-4"><OpenPaper paper={open} title={t.open} locale={locale} onGone={() => setRows((x) => x.filter((y) => y.id !== open.id))} /></div>
        )}
        {mcq && <div className="mt-4"><Row title={t.what}>{[false, true].map((x) => <button key={String(x)} type="button" aria-pressed={alone === x} data-alone={x} onClick={() => setAlone(x)} className={chip(alone === x)}>{x ? t.mcqOnly : t.wholeCheck}</button>)}</Row></div>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {modes.map((m) => (
            <button key={m.id} type="button" disabled={!!busy} onClick={() => go(m.id, m.pace, m.show)} className="flex min-h-24 items-start gap-3 rounded-2xl border border-border p-4 text-left transition hover:border-foreground/40 active:scale-[0.98] disabled:opacity-60">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", m.id === "hall" ? "bg-foreground text-background" : "bg-muted")}>{busy === m.id ? <Loader2 className="size-5 animate-spin" /> : m.icon}</span>
              <span className="min-w-0">
                <span className="block text-[17px] font-bold">{m.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">{busy === m.id ? t.starting : m.text}</span>
              </span>
            </button>
          ))}
        </div>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      </section>

      <section data-check-own>
        <GroupTitle>{t.choose}</GroupTitle>
        <div className="flex flex-col gap-5 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
          <Row title={t.which}>
            <button type="button" aria-pressed={round === null} onClick={() => setRound(null)} className={chip(round === null)}>{t.fresh}</button>
            {rounds.map((_, k) => {
              const b = bestOf(k);
              return (
                <button key={k} type="button" aria-pressed={round === k} aria-label={`${t.question} ${n(k + 1)}${b === null ? "" : `, ${n(b)}%`}`} onClick={() => setRound(k)} className={cn(chip(round === k), "min-w-11 gap-1.5 px-3 tabular-nums")}>
                  {n(k + 1)}{b !== null && <span className={cn("text-xs", round !== k && (b >= 60 ? "text-success" : "text-muted-foreground"))}>{n(b)}%</span>}
                </button>
              );
            })}
          </Row>
          <div className="grid gap-5 sm:grid-cols-2">
            <Row title={t.howMany}>{[1, 2, 3].filter((x) => x <= rounds.length).map((x) => <button key={x} type="button" aria-pressed={many === x} onClick={() => setMany(x)} className={cn(chip(many === x), "tabular-nums")}>{(mcq ? t.setsOf : t.qN).replace("{n}", n(x))}</button>)}</Row>
            <Row title={t.whenShow}>{(["each", "end"] as const).map((x) => <button key={x} type="button" aria-pressed={show === x} onClick={() => setShow(x)} className={chip(show === x)}>{t.shows[x]}</button>)}</Row>
          </div>
          <Row title={t.time}>{(["none", "board", "slow"] as const).map((x) => <button key={x} type="button" aria-pressed={pace === x} onClick={() => setPace(x)} className={chip(pace === x)}>{t.paces[x]}</button>)}</Row>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p aria-live="polite" className="font-bold">{(mcq ? t.setsOf : t.qN).replace("{n}", n(many))}, {t.marksN.replace("{n}", n(marks * many))}, {time}</p>
            <button type="button" disabled={!!busy} onClick={() => go("own", pace, show)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-go px-6 text-[15px] font-semibold text-white transition active:scale-95 disabled:opacity-60 max-sm:w-full">
              {busy === "own" && <Loader2 className="size-5 animate-spin" />} {busy === "own" ? t.starting : t.begin}
            </button>
          </div>
        </div>
      </section>

      {levels.length > 0 && (
        <section>
          <GroupTitle>{t.practiceMore}</GroupTitle>
          <AppList>
            {levels.map(({ l, all }) => <AppRow key={l} href={own({ level: l, source: "all" }, 1)} title={t.levelSets[l - 1]} sub={t.setsDone.replace("{a}", n(all.filter(tried).length)).replace("{b}", n(all.length))} />)}
            {wrong.length > 0 && <AppRow href={own({ level: 0, source: "wrong" }, Math.min(3, wrong.length))} title={t.wrongSets} sub={t.setsN.replace("{n}", n(wrong.length))} />}
          </AppList>
        </section>
      )}
      {weak.length > 0 && (
        <section>
          <GroupTitle>{t.before}</GroupTitle>
          <AppList>
            {weak.slice(0, 6).map((l) => <AppRow key={l.key} href={`${base}/${unitSlug}/${l.slug}`} title={l.title} sub={l.p === null ? t.notTried : t.lastTime.replace("{p}", n(l.p))} />)}
          </AppList>
        </section>
      )}
      {done.length > 0 && <PaperRows title={t.past} rows={done.slice(0, 8)} locale={locale} />}
    </div>
  );
}

/** A paper's name in the reader's language. */
export const titleIn = (p: { title: string; titleEn?: string }, locale: Locale) => (locale === "en" && p.titleEn) || p.title;

const nowMs = () => Date.now();
/** A paper left in the middle: go on with it, or call it off. */
export function OpenPaper({ paper: p, title, onGone, locale }: { paper: PaperRow; title?: string; onGone: () => void; locale: Locale }) {
  const kit = useKit();
  const t = CENTRE[locale];
  return (
    <div className="flex items-center gap-1 rounded-3xl bg-warning-soft pr-2">
      <Link href={`/${locale}${kit.path}/tests/hall?id=${p.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-2">
        <span className="min-w-0 flex-1">
          <span className="block font-bold leading-snug">{title || titleIn(p, locale) || t.goOnText}</span>
          <span className="block text-sm">{p.expiresAt ? t.left.replace("{n}", formatNumber(Math.max(1, Math.ceil((Date.parse(p.expiresAt) - nowMs()) / 60_000)), locale)) : t.noClock}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 font-bold">{t.goOn} <ArrowRight className="size-4" /></span>
      </Link>
      <CancelExam small locale={locale} send={() => fetch(`${kit.api}/papers/${p.id}`, { method: "DELETE" }).catch(() => null)} done={onGone} />
    </div>
  );
}

/** Papers handed in, each with its marks. */
export function PaperRows({ title, rows, locale }: { title: string; rows: PaperRow[]; locale: Locale }) {
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  return (
    <section>
      <h2 className="mb-2 px-1 font-bold">{title}</h2>
      <AppList>
        {rows.map((r) => (
          <AppRow
            key={r.id}
            href={`/${locale}${kit.path}/tests/hall?id=${r.id}`}
            title={titleIn(r, locale) || HALL[locale].result}
            sub={formatDate(r.at, locale, true)}
            trail={r.marks ? <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", r.score / r.marks >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>{n(r.score)}/{n(r.marks)}</span> : null}
          />
        ))}
      </AppList>
    </section>
  );
}
