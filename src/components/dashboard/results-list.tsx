"use client";

import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, ClipboardList, Hourglass, RotateCcw, Search, Timer, Trash2, XCircle } from "@/components/icons";
import { useMemo, useState, useTransition } from "react";

import { removeMyResult } from "@/app/actions/results";
import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

export type ResultItem = {
  id: string;
  title: string;
  slug: string;
  status: string; // in_progress | submitted | grading | graded
  /** An answer waits for a teacher's mark. */
  incomplete?: boolean;
  score: number;
  max: number;
  startedAt: string;
  submittedAt: string | null;
  attemptNo: number;
  passMarks: number | null;
  /** Result published (exams can hold results until a set time). */
  visible: boolean;
  canRetake: boolean;
};

type Filter = "all" | "graded" | "open";
type Sort = "new" | "old" | "high" | "low";
type L = Dict["dash"]["results"] & { all: string; gradedTab: string; openTab: string; empty: string; examCta: string };

const pctOf = (r: ResultItem) => (r.max > 0 ? Math.round((Math.max(0, r.score) / r.max) * 100) : 0);
const shown = (r: ResultItem) => r.status === "graded" && r.visible;

function tone(p: number) {
  if (p >= 80) return { ring: "var(--success)", text: "text-success", soft: "bg-success-soft" };
  if (p >= 65) return { ring: "var(--primary)", text: "text-primary", soft: "bg-primary/10" };
  if (p >= 50) return { ring: "var(--warning)", text: "text-warning", soft: "bg-warning-soft" };
  return { ring: "var(--danger)", text: "text-danger", soft: "bg-danger-soft" };
}

function Ring({ pct, color, size = 60, children }: { pct: number; color: string; size?: number; children: React.ReactNode }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <circle cx="30" cy="30" r={r} fill="none" stroke="var(--muted)" strokeWidth="6" />
        <circle cx="30" cy="30" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
      </svg>
      <span className="relative text-center leading-none">{children}</span>
    </span>
  );
}

function duration(ms: number, locale: Locale) {
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const f = (v: number) => formatNumber(v, locale);
  return locale === "bn" ? (m ? `${f(m)} মি ${f(s)} সে` : `${f(s)} সে`) : m ? `${m}m ${s}s` : `${s}s`;
}

/** My exams: trend, search, status tabs, sort; cards with score ring, pass/fail, grade, retake and delete. */
export function ResultsList({ items: initial, locale, labels: T }: { items: ResultItem[]; locale: Locale; labels: L }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [asking, setAsking] = useState<ResultItem | null>(null);
  const [pending, start] = useTransition();
  const n = (v: number) => formatNumber(v, locale);

  const trend = useMemo(
    () =>
      items
        .filter(shown)
        .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
        .slice(-10),
    [items],
  );

  const trendAvg = trend.length ? Math.round(trend.reduce((a, r) => a + pctOf(r), 0) / trend.length) : 0;
  const counts = useMemo(() => ({ all: items.length, graded: items.filter(shown).length, open: items.filter((r) => !shown(r)).length }), [items]);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = items.filter((r) => (filter === "all" || (filter === "graded" ? shown(r) : !shown(r))) && (!needle || r.title.toLowerCase().includes(needle)));
    if (sort === "old") rows.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    else if (sort === "high") rows.sort((a, b) => Number(shown(b)) - Number(shown(a)) || pctOf(b) - pctOf(a));
    else if (sort === "low") rows.sort((a, b) => Number(shown(b)) - Number(shown(a)) || pctOf(a) - pctOf(b));
    else rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return rows;
  }, [items, q, filter, sort]);

  const remove = (r: ResultItem) =>
    start(async () => {
      const res = await removeMyResult(r.id).catch(() => ({ error: "network" }) as { ok?: boolean; error?: string });
      if (!res?.ok) return void toast(T.failedAction);
      setItems((xs) => xs.filter((x) => x.id !== r.id));
      setAsking(null);
      toast(T.removed);
    });

  const chip = (on: boolean) =>
    cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", on ? "bg-foreground text-background" : "text-foreground/80 hover:bg-muted");

  return (
    <div className="flex flex-col gap-4">
      {trend.length >= 2 && (
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="tint-blue grid size-7 place-items-center rounded-lg">
              <BarChart3 className="size-4" />
            </span>
            <span className="flex-1">{T.trend}</span>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">⌀ {n(trendAvg)}%</span>
          </h2>
          <div className="relative mt-4 flex h-32 items-end gap-1.5 sm:gap-2.5">
            <span className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/25" style={{ bottom: `calc(${trendAvg}% * 0.8)` }} aria-hidden />
            {trend.map((r) => {
              const p = pctOf(r);
              return (
                <Link key={r.id} href={href(locale, `/exams/attempt/${r.id}`)} title={`${r.title} · ${n(p)}%`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] font-semibold tabular-nums text-muted-foreground group-hover:text-foreground">{n(p)}</span>
                  {/* Neutral bars (dark when passed, light grey when not): the number above says the rest. */}
                  <span className={cn("w-full max-w-10 rounded-t-lg transition group-hover:opacity-80", p >= 50 ? "bg-foreground/80" : "bg-foreground/20")} style={{ height: `calc(${Math.max(4, p)}% * 0.8)` }} />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {items.length > 0 && (
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-3 shadow-soft sm:flex-row sm:items-center">
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {(
            [
              ["all", T.all],
              ["graded", T.gradedTab],
              ["open", T.openTab],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} className={chip(filter === k)}>
              {label}
              <span className={cn("text-xs tabular-nums", filter === k ? "opacity-70" : "text-muted-foreground")}>{n(counts[k])}</span>
            </button>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 gap-2">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search} className="h-10 w-full rounded-full bg-muted pl-10 pr-11 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
            <VoiceButton onText={setQ} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={T.sortNew} className="h-10 w-32 shrink-0 rounded-full bg-muted px-3 text-sm sm:w-40">
            <option value="new">{T.sortNew}</option>
            <option value="old">{T.sortOld}</option>
            <option value="high">{T.sortHigh}</option>
            <option value="low">{T.sortLow}</option>
          </select>
        </div>
      </div>
      )}

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
          <span className="grid size-14 place-items-center rounded-full bg-muted">
            <ClipboardList className="size-6" />
          </span>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">{T.empty}</p>
          <Link href={href(locale, "/exams")} className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background">
            {T.examCta} <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : list.length === 0 ? (
        <p className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">{T.noMatch}</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <ResultCard key={r.id} r={r} locale={locale} T={T} onRemove={() => setAsking(r)} />
          ))}
        </ul>
      )}

      <Overlay open={!!asking} onClose={() => setAsking(null)} side="center" title={T.removeTitle} closeLabel={T.cancel} z={90}>
        <div className="p-5">
          {asking && <p className="mb-2 font-semibold">{asking.title}</p>}
          <p className="text-[15px] leading-relaxed text-muted-foreground">{T.removeText}</p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setAsking(null)} className="rounded-full px-4 py-2 text-sm font-semibold transition hover:bg-muted">
              {T.cancel}
            </button>
            <button type="button" disabled={pending} onClick={() => asking && remove(asking)} className="rounded-full bg-danger px-5 py-2 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60">
              {pending ? "…" : T.remove}
            </button>
          </div>
        </div>
      </Overlay>
    </div>
  );
}

function ResultCard({ r, locale, T, onRemove }: { r: ResultItem; locale: Locale; T: L; onRemove: () => void }) {
  const n = (v: number) => formatNumber(v, locale);
  const done = shown(r);
  const p = pctOf(r);
  const c = tone(p);
  const passed = done && r.passMarks != null ? r.score >= r.passMarks : null;
  const grade = p >= 80 ? T.excellent : p >= 65 ? T.good : p >= 50 ? T.fair : T.practice;
  const took = r.submittedAt ? new Date(r.submittedAt).getTime() - new Date(r.startedAt).getTime() : 0;
  const link = href(locale, `/exams/attempt/${r.id}`);
  const running = r.status === "in_progress";
  const state = running ? T.inProgress : r.status === "graded" ? T.waiting : r.incomplete ? T.incomplete : T.grading;

  return (
    <li className="flex flex-col rounded-3xl bg-card shadow-soft transition hover:shadow-hover">
      <Link href={link} className="flex items-start gap-3.5 p-4 pb-3">
        {done ? (
          <Ring pct={p} color={c.ring}>
            <span className={cn("block font-bold tabular-nums tracking-tight", p >= 100 ? "text-[12px]" : "text-[14px]")}>{n(p)}%</span>
          </Ring>
        ) : (
          <span className={cn("grid size-[60px] shrink-0 place-items-center rounded-full", running ? "bg-primary/10 text-primary" : "bg-warning-soft text-warning")}>
            <Hourglass className="size-6" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{r.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" />
              {formatDate(r.startedAt, locale)}
            </span>
            {took > 0 && (
              <span className="inline-flex items-center gap-1">
                <Timer className="size-3.5" />
                {duration(took, locale)}
              </span>
            )}
            {r.attemptNo > 1 && <span>{T.attemptNo.replace("{n}", n(r.attemptNo))}</span>}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-1.5">
            {done ? (
              <>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", c.soft, c.text)}>{grade}</span>
                {passed !== null && (
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", passed ? "bg-success-soft text-success" : "bg-danger-soft text-danger")}>
                    {passed ? <CheckCircle2 className="size-3.5" /> : <XCircle className="size-3.5" />}
                    {passed ? T.passed : T.failed}
                  </span>
                )}
              </>
            ) : (
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", running ? "bg-primary/10 text-primary" : "bg-warning-soft text-warning")}>{state}</span>
            )}
          </span>
        </span>
      </Link>

      <div className="mt-auto flex items-center gap-1 border-t border-border px-2.5 py-2">
        <span className="min-w-0 flex-1 px-1.5 text-sm">
          {done && (
            <>
              <span className="text-muted-foreground">{T.score} </span>
              <b className="tabular-nums">
                {n(r.score)}/{n(r.max)}
              </b>
            </>
          )}
        </span>
        {done && r.canRetake && (
          <Link href={href(locale, `/exams/${r.slug}`)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
            <RotateCcw className="size-4" />
            <span className="hidden min-[400px]:inline">{T.retake}</span>
          </Link>
        )}
        <Link href={link} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background transition hover:opacity-90">
          {running ? T.continue : T.view} <ArrowRight className="size-4" />
        </Link>
        {!running && (
          <button type="button" onClick={onRemove} title={T.remove} aria-label={T.remove} className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-danger-soft hover:text-danger">
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </li>
  );
}
