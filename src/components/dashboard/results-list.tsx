"use client";

import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, ClipboardList, Hourglass, RotateCcw, Search, Timer, Trash2, TrendingUp, XCircle } from "@/components/icons";
import { useMemo, useState, useTransition } from "react";

import { removeMyResult } from "@/app/actions/results";
import { toast } from "@/components/community/toast";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { counted, filterResults, pctOf, subjectAverages, subjectsIn, trendOf, type ResultItem, type ResultQuery } from "@/lib/exam/results-view";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { ResultsText } from "@/lib/i18n/results";
import { cn, href } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

type Filter = "all" | "graded" | "open";
type Sort = "new" | "old" | "high" | "low";
type L = Dict["dash"]["results"] & { all: string; gradedTab: string; openTab: string; empty: string; examCta: string };

const dot = { right: "before:bg-success", wrong: "before:bg-danger", skipped: "before:bg-foreground/30", pending: "before:bg-warning" };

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

const NO_QUERY: ResultQuery = { text: "", subject: "", kind: "", days: 0 };

/** My exams: progress over time, averages by subject, search and filters; cards with score ring, right / wrong / left out, retake and delete. */
export function ResultsList({ items: initial, locale, now, labels: T, text: X }: { items: ResultItem[]; locale: Locale; /** The time of the request, for "last 30 days". */ now: number; labels: L; text: ResultsText }) {
  const [items, setItems] = useState(initial);
  const [q, setQ] = useState<ResultQuery>(NO_QUERY);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("new");
  const [asking, setAsking] = useState<ResultItem | null>(null);
  const [pending, start] = useTransition();
  const n = (v: number) => formatNumber(v, locale);

  const trend = useMemo(() => trendOf(items), [items]);
  const subjects = useMemo(() => subjectAverages(items), [items]);
  const allSubjects = useMemo(() => subjectsIn(items), [items]);
  const found = useMemo(() => filterResults(items, q, now), [items, q, now]);
  const counts = { all: found.length, graded: found.filter(counted).length, open: found.filter((r) => !counted(r)).length };
  const filtering = !!(q.text || q.subject || q.kind || q.days);

  const list = useMemo(() => {
    const rows = found.filter((r) => filter === "all" || (filter === "graded" ? counted(r) : !counted(r)));
    if (sort === "old") rows.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    else if (sort === "high") rows.sort((a, b) => Number(counted(b)) - Number(counted(a)) || pctOf(b) - pctOf(a));
    else if (sort === "low") rows.sort((a, b) => Number(counted(b)) - Number(counted(a)) || pctOf(a) - pctOf(b));
    else rows.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return rows;
  }, [found, filter, sort]);

  const said = (t: NonNullable<typeof trend>) => {
    const d = t.now - t.before;
    return (d > 2 ? X.trend.up : d < -2 ? X.trend.down : X.trend.same).replaceAll("{n}", n(t.n)).replace("{a}", `${n(t.now)}%`).replace("{d}", `${n(Math.abs(d))}%`);
  };

  const remove = (r: ResultItem) =>
    start(async () => {
      const res = await removeMyResult(r.id).catch(() => ({ error: "network" }) as { ok?: boolean; error?: string });
      if (!res?.ok) return void toast(T.failedAction);
      setItems((xs) => xs.filter((x) => x.id !== r.id));
      setAsking(null);
      toast(T.removed);
    });

  const select = (on: boolean) => cn("h-11 w-full min-w-0 truncate rounded-full px-3 text-sm outline-none focus:ring-2 focus:ring-foreground/15", on ? "bg-foreground/10 font-semibold" : "bg-muted");
  const chip = (on: boolean) =>
    cn("inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", on ? "bg-foreground text-background" : "text-foreground/80 hover:bg-muted");

  return (
    <div className="flex flex-col gap-4">
      {(trend || subjects.length > 1) && (
        <div className={cn("grid items-start gap-4", trend && subjects.length > 1 && "lg:grid-cols-[3fr_2fr]")}>
          {trend && (
            <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <span className="tint-blue grid size-7 place-items-center rounded-lg">
                  <TrendingUp className="size-4" />
                </span>
                {X.trend.title}
              </h2>
              <p className="mt-2 text-sm">{said(trend)}</p>
              <div className="mt-4 flex h-32 items-end gap-1.5 sm:gap-2.5">
                {trend.points.map((r) => {
                  const p = pctOf(r);
                  return (
                    <Link key={r.id} href={href(locale, `/exams/attempt/${r.id}`)} aria-label={`${r.title}: ${n(p)}%`} title={`${r.title} · ${n(p)}% · ${formatDate(r.startedAt, locale)}`} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[10px] font-semibold tabular-nums text-muted-foreground group-hover:text-foreground">{n(p)}</span>
                      {/* Neutral bars (dark when passed, light grey when not): the number above says the rest. */}
                      <span className={cn("w-full max-w-10 rounded-t-lg transition group-hover:opacity-80", p >= 50 ? "bg-foreground/80" : "bg-foreground/20")} style={{ height: `calc(${Math.max(4, p)}% * 0.8)` }} />
                    </Link>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-muted-foreground">{X.trend.hint}</p>
            </section>
          )}
          {subjects.length > 1 && (
            <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold">
                <span className="tint-violet grid size-7 place-items-center rounded-lg">
                  <BarChart3 className="size-4" />
                </span>
                {X.subjects.title}
              </h2>
              <ul className="mt-2 flex max-h-56 flex-col overflow-y-auto">
                {subjects.map((s) => (
                  <li key={s.id}>
                    <button type="button" aria-pressed={q.subject === s.id} onClick={() => setQ({ ...q, subject: q.subject === s.id ? "" : s.id })} className={cn("w-full rounded-xl px-2 py-2 text-left text-sm transition hover:bg-muted", q.subject === s.id && "bg-muted")}>
                      <span className="flex items-baseline gap-2">
                        <span className="min-w-0 flex-1 truncate font-medium">{s.name}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{X.subjects.exams.replace("{n}", n(s.exams))}</span>
                        <b className="w-11 shrink-0 text-right tabular-nums">{n(s.pct)}%</b>
                      </span>
                      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-foreground/10">
                        <span className={cn("block h-full rounded-full", s.pct >= 50 ? "bg-foreground/80" : "bg-warning")} style={{ width: `${Math.max(2, s.pct)}%` }} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 px-2 text-xs text-muted-foreground">{X.subjects.hint}</p>
            </section>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-col gap-2.5 rounded-3xl bg-card p-3 shadow-soft">
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <label className="relative min-w-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q.text} onChange={(e) => setQ({ ...q, text: e.target.value })} placeholder={T.search} aria-label={T.search} className="h-11 w-full rounded-full bg-muted pl-10 pr-11 text-[15px] outline-none focus:ring-2 focus:ring-foreground/15" />
              <VoiceButton onText={(text) => setQ({ ...q, text })} className="absolute right-0.5 top-1/2 -translate-y-1/2" />
            </label>
            <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] sm:mx-0 sm:px-0">
              {(
                [
                  ["all", T.all],
                  ["graded", T.gradedTab],
                  ["open", T.openTab],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={chip(filter === k)}>
                  {label}
                  <span className={cn("text-xs tabular-nums", filter === k ? "opacity-70" : "text-muted-foreground")}>{n(counts[k])}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {allSubjects.length > 0 && (
              <select value={q.subject} onChange={(e) => setQ({ ...q, subject: e.target.value })} aria-label={X.subjects.all} className={select(!!q.subject)}>
                <option value="">{X.subjects.all}</option>
                {allSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
            <select value={q.kind} onChange={(e) => setQ({ ...q, kind: e.target.value as ResultQuery["kind"] })} aria-label={X.kind.all} className={select(!!q.kind)}>
              <option value="">{X.kind.all}</option>
              {(["own", "practice", "live"] as const).map((k) => (
                <option key={k} value={k}>
                  {X.kind[k]}
                </option>
              ))}
            </select>
            <select value={q.days} onChange={(e) => setQ({ ...q, days: Number(e.target.value) })} aria-label={X.days[0]} className={select(!!q.days)}>
              {[0, 7, 30, 90].map((d) => (
                <option key={d} value={d}>
                  {X.days[d]}
                </option>
              ))}
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={X.sort} className={select(false)}>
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
        <div className="rounded-3xl bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">
          <p>{T.noMatch}</p>
          {(filtering || filter !== "all") && (
            <button type="button" onClick={() => (setQ(NO_QUERY), setFilter("all"))} className="mt-3 h-11 rounded-full bg-muted px-5 font-semibold text-foreground transition hover:bg-foreground/10">
              {X.clear}
            </button>
          )}
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <ResultCard key={r.id} r={r} locale={locale} T={T} X={X} onRemove={() => setAsking(r)} />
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

function ResultCard({ r, locale, T, X, onRemove }: { r: ResultItem; locale: Locale; T: L; X: ResultsText; onRemove: () => void }) {
  const n = (v: number) => formatNumber(v, locale);
  const done = counted(r);
  const p = pctOf(r);
  const c = tone(p);
  const passed = done && r.passMarks != null ? r.score >= r.passMarks : null;
  const grade = p >= 80 ? T.excellent : p >= 65 ? T.good : p >= 50 ? T.fair : T.practice;
  const took = r.submittedAt ? new Date(r.submittedAt).getTime() - new Date(r.startedAt).getTime() : 0;
  const link = href(locale, `/exams/attempt/${r.id}`);
  const running = r.status === "in_progress";
  const c4 = r.counts;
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
          {!running && c4 && (
            <span className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs tabular-nums text-muted-foreground">
              {(["right", "wrong", "skipped", "pending"] as const).map((k) => (c4[k] > 0 || k === "right" ? <span key={k} className={cn("inline-flex items-center gap-1.5 before:size-1.5 before:rounded-full", dot[k])}>{X.counts[k].replace("{n}", n(c4[k]))}</span> : null))}
            </span>
          )}
          {!running && r.visible && !done && r.incomplete && <span className="mt-1.5 block text-xs text-warning">{X.incomplete}</span>}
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
