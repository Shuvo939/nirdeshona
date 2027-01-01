"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ArrowRight, ChevronDown, ClipboardCheck, ListChecks, Loader2, RotateCcw, SlidersHorizontal } from "@/components/icons";
import Link from "@/components/ui/link";
import { packOwn, poolOf, standing, weakest, type Level, type Tried } from "@/lib/course-kit/own-exam";
import type { PaperRow } from "@/lib/course-kit/papers";
import type { SetItem, SetRow } from "@/lib/course-kit/sets";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { PaperRows, titleIn, useStartPaper } from "./board-check";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { SetList } from "./set-list";

/** An item as the exam pages need it: what it is worth and its practice sets, no texts. */
export type CentreItem = { id: string; name: string; unit: string; worth: number; each: SetItem["each"]; marks?: true; write?: true; rows: SetRow[] };
export type CentreModel = { id: string; name: string; marks: number; minutes: number; count: number };

const card = "rounded-3xl bg-card p-4 shadow-soft";
const nowMs = () => Date.now();
const pill = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");

/** The learner's tries by set, from what the course page already knows. */
export function useTried(): Tried {
  const { me } = useCourseMe();
  return useMemo(() => Object.fromEntries(Object.entries(me?.lessons ?? {}).filter(([k]) => k.startsWith("set"))), [me]);
}

/** A course's exam centre: what is open, four ways to sit an exam, weak items, last results, and every item with its sets on touch. */
export function ExamCentre({ items, models, soon, locale }: { items: CentreItem[]; models: CentreModel[]; soon: { title: string; marks: number }[]; locale: Locale }) {
  const t = CENTRE[locale];
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  const base = `/${locale}${kit.path}`;
  const { me } = useCourseMe();
  const tried = useTried();
  const { start, busy, err } = useStartPaper(locale);
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const signed = !!me;
  useEffect(() => {
    if (!signed) return;
    void fetch(`${kit.api}/papers`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ papers: PaperRow[] }>) : null))
      .then((j) => j && setPapers(j.papers))
      .catch(() => {});
  }, [kit, signed]);
  const open = papers.filter((p) => p.open).slice(0, 3);
  const past = papers.filter((p) => !p.open).slice(0, 5);
  const weak = weakest(items, tried);
  const wrong = items.map((i) => ({ i, n: poolOf(i, { source: "wrong", level: 0 }, tried).length })).filter((x) => x.n);
  const wrongs = wrong.reduce((s, x) => s + x.n, 0);
  const again = packOwn({ pick: Object.fromEntries(wrong.slice(0, 10).map((x) => [x.i.id, Math.min(2, x.n)])), source: "wrong", level: 0, minutes: null, show: "each" });

  return (
    <div className="flex flex-col gap-7">
      {open.length > 0 && (
        <section className="flex flex-col gap-2" data-open-papers>
          {open.map((p) => (
            <Link key={p.id} href={`${base}/tests/hall?id=${p.id}`} className="flex min-h-16 items-center gap-3 rounded-3xl bg-warning-soft px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{titleIn(p, locale) || t.goOnText}</span>
                <span className="block text-sm">{p.expiresAt ? t.left.replace("{n}", n(Math.max(1, Math.ceil((Date.parse(p.expiresAt) - nowMs()) / 60_000)))) : t.noClock}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 font-bold">{t.goOn} <ArrowRight className="size-4" /></span>
            </Link>
          ))}
        </section>
      )}

      <section>
        <GroupTitle>{t.ways}</GroupTitle>
        <div className="grid grid-cols-2 gap-3 max-[339px]:grid-cols-1">
          {models.length > 0 && <Way href="#models" icon={<ClipboardCheck />} title={t.model} text={t.modelText} />}
          <Way href="#items" icon={<ListChecks />} title={t.byItem} text={t.byItemText} />
          <Way href={`${base}/tests/own`} icon={<SlidersHorizontal />} title={t.own} text={t.ownText} />
          <button type="button" disabled={!wrongs || !!busy} onClick={() => void start("wrong", { own: again, title: t.wrong })} className={cn(WAY, "text-left disabled:opacity-60")}>
            <WayBody icon={busy === "wrong" ? <Loader2 className="animate-spin" /> : <RotateCcw />} title={t.wrong} text={wrongs ? t.wrongText.replace("{n}", n(wrongs)) : t.wrongNone} />
          </button>
        </div>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      </section>

      {weak.length > 0 && (
        <section>
          <GroupTitle>{t.weak}</GroupTitle>
          <AppList>
            {weak.map(({ item, done, part }) => (
              <AppRow
                key={item.id}
                title={<span lang="en">{item.name}</span>}
                sub={t.weakText.replace("{p}", n(Math.round(part * 100))).replace("{n}", n(done))}
                trail={<Link href={`${base}/tests/own?q=${encodeURIComponent(packOwn({ pick: { [item.id]: 2 }, source: "all", level: 0, minutes: null, show: "each" }))}`} className="inline-flex h-10 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold">{t.weakGo}</Link>}
              />
            ))}
          </AppList>
        </section>
      )}

      {models.length > 0 && (
        <section id="models" className="scroll-mt-24">
          <GroupTitle>{t.models}</GroupTitle>
          <div className="flex flex-col gap-3">
            {models.map((g) => (
              <Models key={g.id} group={g} papers={papers} start={start} busy={busy} locale={locale} />
            ))}
          </div>
        </section>
      )}

      {past.length > 0 && <PaperRows title={t.last} rows={past} locale={locale} />}

      {items.length > 0 && (
        <section id="items" className="scroll-mt-24">
          <GroupTitle>{t.items}</GroupTitle>
          <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} tried={tried} base={base} locale={locale} />
            ))}
          </div>
        </section>
      )}
      {soon.length > 0 && (
        <section>
          <GroupTitle>{t.soon}</GroupTitle>
          <AppList cols>
            {soon.map((s) => (
              <AppRow key={s.title} title={s.title} sub={s.marks ? t.marks.replace("{n}", n(s.marks)) : undefined} />
            ))}
          </AppList>
        </section>
      )}
    </div>
  );
}

const WAY = cn(card, "flex h-full flex-col gap-2 transition active:scale-[0.98] sm:flex-row sm:items-center sm:gap-3.5");
const WayBody = ({ icon, title, text }: { icon: ReactNode; title: string; text: string }) => (
  <>
    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted [&_svg]:size-[22px]">{icon}</span>
    <span className="min-w-0">
      <span className="block font-bold leading-snug">{title}</span>
      <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{text}</span>
    </span>
  </>
);
const Way = ({ href, ...p }: { href: string; icon: ReactNode; title: string; text: string }) => (
  <Link href={href} className={WAY}><WayBody {...p} /></Link>
);

function Models({ group: g, papers, start, busy, locale }: { group: CentreModel; papers: PaperRow[]; start: (id: string, body: unknown) => Promise<void>; busy: string | null; locale: Locale }) {
  const t = CENTRE[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { setLocked } = useCourseMe();
  return (
    <div className={card}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-bold">{g.name}</span><span className="text-sm text-muted-foreground">{t.modelMeta.replace("{n}", n(g.marks)).replace("{t}", n(g.minutes))}</span></p>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {Array.from({ length: g.count }, (_, i) => i + 1).map((k) => {
          const id = `${g.id}-${k}`;
          const got = papers.find((p) => p.ref === `model:${id}` && !p.open);
          return (
            <button key={k} type="button" disabled={!!busy} aria-label={`${g.name} ${n(k)}`} onClick={() => void start(id, { model: g.id, n: k })} className={cn("flex min-h-14 flex-col items-center justify-center rounded-2xl border border-border font-bold tabular-nums transition active:scale-95", got && "bg-success-soft", setLocked(k) && "text-muted-foreground")}>
              {busy === id ? <Loader2 className="size-5 animate-spin" /> : n(k)}
              {got && got.marks > 0 && <span className="text-xs font-semibold">{n(got.score)}/{n(got.marks)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const STATES = ["all", "left", "wrong", "right"] as const;
/** One line for an item; its sets come on touch, by level and by what was done. */
function ItemRow({ item, tried, base, locale }: { item: CentreItem; tried: Tried; base: string; locale: Locale }) {
  const t = CENTRE[locale];
  const n = (x: number) => formatNumber(x, locale);
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState<Level>(0);
  const [state, setState] = useState<(typeof STATES)[number]>("all");
  const s = standing(item, tried);
  const rows = open
    ? item.rows.filter((r) => {
        const x = tried[r.key];
        return (!level || r.level === level) && (state === "all" || (state === "left" ? !x : state === "wrong" ? !!x && x.last < x.total : !!x && x.last >= x.total));
      })
    : [];
  return (
    <div className="border-t border-border first:border-t-0" data-item={item.id}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold leading-snug">{item.unit}</span>
          <span className="mt-0.5 block text-[13px] text-muted-foreground">{t.marks.replace("{n}", n(item.worth))}{s ? ` · ${t.avg.replace("{p}", n(Math.round(s.part * 100)))}` : ""}</span>
        </span>
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", s ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{t.done.replace("{a}", n(s?.done ?? 0)).replace("{b}", n(item.rows.length))}</span>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="border-t border-border bg-canvas/60 p-3 sm:p-4">
          <div className="-mx-1 mb-3 flex flex-wrap gap-2 px-1">
            <div role="group" className="flex flex-wrap gap-1.5">
              {STATES.map((x) => <button key={x} type="button" aria-pressed={state === x} onClick={() => setState(x)} className={pill(state === x)}>{t.states[x]}</button>)}
            </div>
            <div role="group" className="flex flex-wrap gap-1.5">
              {([1, 2, 3] as const).filter((l) => item.rows.some((r) => r.level === l)).map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(level === l ? 0 : l)} className={pill(level === l)}>{t.levels[l]}</button>)}
            </div>
          </div>
          {rows.length ? <SetList rows={rows} base={base} locale={locale} item={item} /> : <p className="p-4 text-center text-[15px] text-muted-foreground">{t.noneHere}</p>}
        </div>
      )}
    </div>
  );
}
