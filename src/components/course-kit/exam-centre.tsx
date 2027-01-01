"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

import { AppList, AppRow, GroupTitle } from "@/components/course-kit/app-list";
import { ChevronDown, ChevronRight, Loader2, Lock, RotateCcw, SlidersHorizontal } from "@/components/icons";
import Link from "@/components/ui/link";
import { modelNth } from "@/lib/course-kit/model-name";
import { packOwn, standing, weakest, wrongAgain, type Level, type Tried } from "@/lib/course-kit/own-exam";
import type { PaperRow } from "@/lib/course-kit/papers";
import type { SetItem, SetRow } from "@/lib/course-kit/sets";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { OpenPaper, PaperRows, useStartPaper } from "./board-check";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { PartsList } from "./parts-list";
import { Segments } from "./segments";
import { SetList } from "./set-list";

/** An item as the exam pages need it: what it is worth and its practice sets, no texts. */
export type CentreItem = { id: string; name: string; unit: string; worth: number; each: SetItem["each"]; marks?: true; write?: true; parts?: true; mcq?: true; /** Minutes for a mark, where the board gives it its own. */ pace?: number; rows: SetRow[] };
/** What an item is called in a list: a question in parts after its chapter. */
export const itemName = (i: CentreItem) => (i.parts || i.mcq ? i.unit : i.name);
export type CentreModel = { id: string; name: string; marks: number; minutes: number; count: number; /** Real papers, by name; not model tests of ours. */ names?: string[]; choose?: number; quiet?: true };
/** A tab of the course's own. `groups`: the papers (ModelGroup ids) shown under it. */
export type CentreTab = { id: string; label: string; panel: ReactNode; groups?: string[]; last?: true };

const card = "rounded-3xl bg-card p-4 shadow-soft";
const pill = (on: boolean) => cn("inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");

/** The learner's tries by set, from what the course page already knows. */
export function useTried(): Tried {
  const { me } = useCourseMe();
  return useMemo(() => Object.fromEntries(Object.entries(me?.lessons ?? {}).filter(([k]) => k.startsWith("set"))), [me]);
}

/** A course's exam centre: what is open, an exam of one's own, mistakes again; then model tests, every question of the paper with its sets, and results, each in its tab. */
export function ExamCentre({ items, models, soon, tabs = [], itemsLabel, itemsEnd, locale }: { items: CentreItem[]; models: CentreModel[]; tabs?: CentreTab[]; /** Another name for the tab of questions, and what stands under them. */ itemsLabel?: string; itemsEnd?: ReactNode; soon: { title: string; marks: number }[]; locale: Locale }) {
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
  const past = papers.filter((p) => !p.open);
  const weak = weakest(items, tried);
  const { sets: wrongs, own: wrongOwn } = wrongAgain(items, tried);
  const again = packOwn(wrongOwn);
  const parts = [
    { id: "grammar", title: t.grammarPart, items: items.filter((i) => !i.write) },
    { id: "write", title: t.writePart, items: items.filter((i) => i.write) },
  ].filter((g) => g.items.length);

  const byItem = (
    <div className="flex flex-col gap-7">
      {weak.length > 0 && (
        <section>
          <GroupTitle>{t.weak}</GroupTitle>
          <AppList>
            {weak.map(({ item, done, part }) => (
              <AppRow
                key={item.id}
                title={<span lang={item.parts ? undefined : "en"}>{itemName(item)}</span>}
                sub={t.weakText.replace("{p}", n(Math.round(part * 100))).replace("{n}", n(done))}
                trail={<Link href={`${base}/tests/own?q=${encodeURIComponent(packOwn({ pick: { [item.id]: 2 }, source: "all", level: 0, minutes: null, show: "each" }))}`} className="inline-flex h-10 shrink-0 items-center rounded-full bg-muted px-4 text-sm font-semibold">{t.weakGo}</Link>}
              />
            ))}
          </AppList>
        </section>
      )}
      {parts.map((g) => (
        <section key={g.id}>
          <GroupTitle>{parts.length > 1 ? g.title : t.allItems}</GroupTitle>
          <div className="overflow-hidden rounded-3xl bg-card shadow-soft">
            {g.items.map((item) => (
              <ItemRow key={item.id} item={item} tried={tried} base={base} locale={locale} />
            ))}
          </div>
        </section>
      ))}
      {itemsEnd}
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

  const taken = tabs.flatMap((x) => x.groups ?? []);
  const free = models.filter((m) => !taken.includes(m.id));
  const show = (groups: CentreModel[]) => <Models groups={groups} papers={papers} start={start} busy={busy} locale={locale} />;
  const tab = ({ id, label, panel, groups }: CentreTab) => ({
    id,
    label,
    panel: <div className="flex flex-col gap-7">{groups && models.some((m) => groups.includes(m.id)) && show(models.filter((m) => groups.includes(m.id)))}{panel}</div>,
  });
  return (
    <div className="flex flex-col gap-6">
      {open.length > 0 && (
        <section className="flex flex-col gap-2" data-open-papers>
          {open.map((p) => <OpenPaper key={p.id} paper={p} locale={locale} onGone={() => setPapers((x) => x.filter((y) => y.id !== p.id))} />)}
        </section>
      )}

      <section>
        <div className="grid divide-border overflow-hidden rounded-3xl bg-card shadow-soft max-sm:divide-y sm:grid-cols-2 sm:divide-x">
          <Link href={`${base}/tests/own`} className={WAY}><WayBody icon={<SlidersHorizontal />} title={t.own} text={t.ownText} /></Link>
          <button type="button" disabled={!wrongs || !!busy} onClick={() => void start("wrong", { own: again, title: t.wrong })} className={cn(WAY, "text-left disabled:opacity-60")}>
            <WayBody icon={busy === "wrong" ? <Loader2 className="animate-spin" /> : <RotateCcw />} title={t.wrong} text={wrongs ? t.wrongText.replace("{n}", n(wrongs)) : t.wrongNone} />
          </button>
        </div>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      </section>

      <Segments
        label={t.ways}
        scroll={tabs.length > 0}
        items={[
          ...tabs.filter((x) => !x.last).map(tab),
          ...(free.length > 0 ? [{ id: "models", label: t.models, panel: show(free) }] : []),
          { id: "items", label: itemsLabel ?? t.byItem, panel: byItem },
          ...tabs.filter((x) => x.last).map(tab),
          {
            id: "results",
            label: t.results,
            panel: past.length > 0 ? <PaperRows title={t.last} rows={past} locale={locale} /> : <p className={cn(card, "p-8 text-center text-[15px] text-muted-foreground")}>{t.noResults}</p>,
          },
        ]}
      />
    </div>
  );
}

const WAY = "flex min-h-20 items-center gap-3.5 px-4 py-3 transition-colors hover:bg-muted/50 active:bg-muted";
const WayBody = ({ icon, title, text }: { icon: ReactNode; title: string; text: string }) => (
  <>
    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted [&_svg]:size-[22px]">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block font-bold leading-snug">{title}</span>
      <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{text}</span>
    </span>
    <ChevronRight className="size-5 shrink-0 text-muted-foreground/60" aria-hidden />
  </>
);

/** Nirdeshona's own model tests: the next one to sit on top, then each as a paper of its own, by name. */
function Models({ groups, papers, start, busy, locale }: { groups: CentreModel[]; papers: PaperRow[]; start: (id: string, body: unknown) => Promise<void>; busy: string | null; locale: Locale }) {
  const t = CENTRE[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { setLocked } = useCourseMe();
  const time = (min: number) => {
    const [h, m] = [Math.floor(min / 60), min % 60];
    return (!h ? t.minutesOnly : m ? t.hoursMin : t.hours).replace("{h}", n(h)).replace("{m}", n(m));
  };
  const last = (g: CentreModel, k: number) => papers.find((p) => p.ref === `model:${g.id}-${k}` && !p.open);
  const ks = (g: CentreModel) => Array.from({ length: g.count }, (_, i) => i + 1);
  // Nirdeshona's next model on top; real papers are only listed, each by its name.
  const whole = groups.find((g) => !g.names && !g.quiet);
  const next = whole ? (ks(whole).find((k) => !last(whole, k)) ?? 1) : 1;
  const go = (g: CentreModel, k: number) => void start(`${g.id}-${k}`, { model: g.id, n: k });
  return (
    <div className="flex flex-col gap-7">
      {whole && <article className="matte rounded-3xl p-5 text-white sm:flex sm:items-center sm:gap-6 sm:p-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold opacity-80">{t.byNd}</p>
          <h2 className="mt-1 font-display text-2xl font-bold leading-tight">{t.nextModel}: {modelNth(next, locale)}</h2>
          <p className="mt-1 text-[15px] font-semibold">{t.marks.replace("{n}", n(whole.marks))}, {time(whole.minutes)}</p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed opacity-80">{t.byNdText}</p>
        </div>
        <button type="button" disabled={!!busy} onClick={() => go(whole, next)} className="mt-4 inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 font-semibold text-black transition active:scale-95 disabled:opacity-60 max-sm:w-full sm:mt-0">
          {busy === `${whole.id}-${next}` && <Loader2 className="size-5 animate-spin" />} {t.begin}
        </button>
      </article>}
      {groups.map((g) => (
        <section key={g.id}>
          <GroupTitle note={t.modelsDone.replace("{a}", n(ks(g).filter((k) => last(g, k)).length)).replace("{b}", n(g.count))}>{g.name}</GroupTitle>
          {g.choose && <p className="mb-3 max-w-3xl text-sm text-muted-foreground">{PARTS_TEXT[locale].choose.replaceAll("{n}", n(g.choose))}</p>}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {ks(g).map((k) => {
              const id = `${g.id}-${k}`;
              const got = last(g, k);
              return (
                <button key={k} type="button" data-model={id} disabled={!!busy} onClick={() => go(g, k)} className={cn(card, "flex flex-col text-left transition hover:shadow-float active:scale-[0.98] disabled:opacity-60")}>
                  {!g.names && <span className="text-xs font-semibold text-muted-foreground">{t.nd}</span>}
                  <span className="mt-0.5 block font-bold leading-snug">{g.names?.[k - 1] ?? modelNth(k, locale)}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{t.marks.replace("{n}", n(g.marks))}, {time(g.minutes)}</span>
                  <span className="mt-auto flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-3 text-sm font-semibold">
                    <span className="inline-flex items-center gap-1.5">{busy === id ? <Loader2 className="size-4 animate-spin" /> : setLocked(k) ? <Lock className="size-4" /> : null}{got ? t.again : t.begin}</span>
                    {got && got.marks > 0 && <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold tabular-nums", got.score / got.marks >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>{n(got.score)}/{n(got.marks)}</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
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
        <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums", s ? "bg-success-soft text-success" : "bg-muted text-muted-foreground")}>{(item.parts ? t.doneQ : t.done).replace("{a}", n(s?.done ?? 0)).replace("{b}", n(item.rows.length))}</span>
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
          {rows.length && item.parts ? <PartsList rows={rows} worth={item.worth} locale={locale} /> : rows.length ? <SetList rows={rows} base={base} locale={locale} item={item} /> : <p className="p-4 text-center text-[15px] text-muted-foreground">{t.noneHere}</p>}
        </div>
      )}
    </div>
  );
}
