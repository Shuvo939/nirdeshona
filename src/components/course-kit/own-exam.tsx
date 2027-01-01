"use client";

import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, ListChecks, Loader2, Minus, Plus, RotateCcw, Save, Share2, SlidersHorizontal, Trash2 } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { shareLink } from "@/components/ui/share-link";
import { MAX_EACH, MAX_MINUTES, MAX_SETS, packOwn, quickPick, sizeOf, SOURCES, unpackOwn, weakest, wrongAgain, type Level, type Own, worthIn } from "@/lib/course-kit/own-exam";
import { PARTS_ASKED, type PartsAsked } from "@/lib/course-kit/parts-set";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { PARTS_TEXT } from "@/lib/i18n/parts";
import { MAX_SETUPS } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import { useStartPaper } from "./board-check";
import { itemName, useTried, type CentreItem } from "./exam-centre";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { useCoursePrefs } from "./prefs";
import { EnrolButton } from "./pro-gate";

export type OwnGroup = { id: string; name: string; items: CentreItem[] };
type Pace = "board" | "slow" | "mine" | "none";

const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
const chip = (on: boolean) => cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");
const btn = "inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-[15px] font-semibold transition active:scale-95 disabled:opacity-50";

/**
 * An exam of the learner's own (docs/EXAMS.md, 2.3), or the one a friend sent. The address may bring a choice (?q=…, lib/course-kit/own-exam.ts)
 * or the very questions of a friend's exam (?same=slug,slug&t=minutes&r=end).
 */
export function OwnExam({ groups, models, locale }: { groups: OwnGroup[]; /** The course has model tests. */ models: boolean; locale: Locale }) {
  const q = useSearchParams();
  const items = groups.flatMap((g) => g.items);
  const same = (q.get("same") ?? "").split(",").filter(Boolean).slice(0, MAX_SETS);
  const [alone, setAlone] = useState(false);
  const body = same.length && !alone ? <Friend slugs={same} items={items} minutes={Math.min(MAX_MINUTES, Number(q.get("t")) || 0) || null} show={q.get("r") === "each" ? "each" : "end"} asked={PARTS_ASKED.find((a) => a === q.get("a")) ?? "all"} onOwn={() => setAlone(true)} locale={locale} /> : <Builder key={q.get("q") ?? ""} groups={groups} items={items} first={unpackOwn(q.get("q"))} locale={locale} />;
  return (
    <div className="flex flex-col gap-6">
      <Ways items={items} models={models} locale={locale} />
      {body}
    </div>
  );
}

/** The way back to the exam centre, and the other ways to sit an exam beside this one. */
function Ways({ items, models, locale }: { items: CentreItem[]; models: boolean; locale: Locale }) {
  const t = CENTRE[locale];
  const kit = useKit();
  const wrong = wrongAgain(items, useTried());
  const base = `/${locale}${kit.path}/tests`;
  const tab = "inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition active:scale-95 [&_svg]:size-[18px]";
  return (
    <nav aria-label={t.ways} className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
      <Link href={base} className={cn(tab, "bg-card shadow-soft")}><ArrowLeft /> {t.centre}</Link>
      <span aria-current="page" className={cn(tab, "bg-foreground text-background")}><SlidersHorizontal /> {t.ownTab}</span>
      <Link href={`${base}#items`} className={cn(tab, "bg-card shadow-soft")}><ListChecks /> {t.byItem}</Link>
      {models && <Link href={`${base}#models`} className={cn(tab, "bg-card shadow-soft")}><ClipboardCheck /> {t.models}</Link>}
      {wrong.sets > 0 && <Link href={`${base}/own?q=${encodeURIComponent(packOwn(wrong.own))}`} className={cn(tab, "bg-card shadow-soft")}><RotateCcw /> {t.wrong}</Link>}
    </nav>
  );
}

function Friend({ slugs, items, minutes, show, asked, onOwn, locale }: { asked: PartsAsked; slugs: string[]; items: CentreItem[]; minutes: number | null; show: "end" | "each"; onOwn: () => void; locale: Locale }) {
  const t = CENTRE[locale];
  const n = (x: number) => formatNumber(x, locale);
  const { enrolled, setLocked } = useCourseMe();
  const { start, busy, err } = useStartPaper(locale);
  const found = slugs.map((s) => items.flatMap((i) => i.rows.filter((r) => r.slug === s).map((r) => ({ i, r })))[0]);
  const all = found.every(Boolean);
  const shut = all && enrolled === true && found.some((f) => setLocked(f.r.n));
  return (
    <section className={cn(card, "flex flex-col gap-4")} data-friend>
      <div>
        <h2 className="text-lg font-bold">{t.friend}</h2>
        <p className="mt-1 text-[15px]">{!all ? t.badLink : shut ? t.pro : t.friendText.replace("{q}", n(slugs.length)).replace("{m}", n(found.reduce((s, f) => s + worthIn(f.i, { asked }), 0)))} {all && !shut && (minutes ? t.totalTime.replace("{t}", n(minutes)) : t.noTime)}</p>
        {all && <p className="mt-1 text-sm text-muted-foreground">{[...new Set(found.map((f) => itemName(f.i)))].join(", ")}</p>}
      </div>
      {err && <p role="alert" className="rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      <div className="flex flex-wrap gap-2">
        {all && !shut && (enrolled === false ? <EnrolButton locale={locale} className="h-12 bg-go text-white" /> : (
          <button type="button" disabled={!!busy} onClick={() => void start("same", { same: slugs, minutes, show, asked })} className={cn(btn, "bg-go text-white")}>{busy ? <Loader2 className="size-5 animate-spin" /> : null}{busy ? t.starting : t.start}</button>
        ))}
        <button type="button" onClick={onOwn} className={cn(btn, "bg-muted")}>{t.friendOwn}</button>
      </div>
    </section>
  );
}

function Builder({ groups, items, first, locale }: { groups: OwnGroup[]; items: CentreItem[]; first: Own | null; locale: Locale }) {
  const t = CENTRE[locale];
  const kit = useKit();
  const n = (x: number) => formatNumber(x, locale);
  const { enrolled, setLocked } = useCourseMe();
  const tried = useTried();
  const { settings, set } = useCoursePrefs();
  const kept = settings.setups ?? [];
  const { start, busy, err } = useStartPaper(locale);
  const known = new Set(items.map((i) => i.id));
  const [step, setStep] = useState(first ? 3 : 1);
  const [own, setOwn] = useState<Own>(first ? { ...first, pick: Object.fromEntries(Object.entries(first.pick).filter(([id]) => known.has(id))) } : { pick: {}, source: "all", level: 0, minutes: null, show: "end" });
  const [pace, setPace] = useState<Pace>(first ? (first.minutes === null ? "none" : "mine") : "board");
  const [mine, setMine] = useState(first?.minutes ?? 30);
  const [name, setName] = useState("");
  const change = (p: Partial<Own>) => setOwn((o) => ({ ...o, ...p }));
  const pick = (id: string, by: number) => setOwn((o) => ({ ...o, pick: { ...o.pick, [id]: Math.max(0, Math.min(MAX_EACH, (o.pick[id] ?? 0) + by)) } }));

  // How many sets of an item are open to this learner: the page's rows know, the server asks again.
  const most = enrolled ? Math.max(0, ...items.flatMap((i) => i.rows.map((r) => (setLocked(r.n) ? 0 : r.n)))) : Infinity;
  const size = sizeOf(items, own, tried, most);
  const wanted = Object.values(own.pick).reduce((a, b) => a + b, 0);
  const minutes = pace === "none" ? null : pace === "mine" ? Math.max(1, Math.min(MAX_MINUTES, mine || 1)) : Math.ceil(size.minutes * (pace === "slow" ? 1.5 : 1));
  const full: Own = { ...own, minutes };
  const link = `/${locale}${kit.path}/tests/own?q=${encodeURIComponent(packOwn(full))}`;

  const one = (list: CentreItem[]) => Object.fromEntries(list.map((i) => [i.id, 1]));
  const weak = weakest(items, tried, 3);
  const quick = quickPick(items, tried, 30);
  const samePick = (p: Record<string, number>) => JSON.stringify(Object.entries(p).filter(([, x]) => x).sort()) === JSON.stringify(Object.entries(own.pick).filter(([, x]) => x).sort());
  const ready: { id: string; label: string; own: Partial<Own>; pace: Pace }[] = [
    ...groups.map((g) => ({ id: g.id, label: t.only.replace("{x}", g.name), own: { pick: one(g.items) }, pace: "board" as const })),
    ...(groups.length > 1 ? [{ id: "whole", label: t.wholePaper, own: { pick: one(items) }, pace: "board" as const }] : []),
    ...(Object.keys(quick).length ? [{ id: "today", label: t.today, own: { pick: quick }, pace: "board" as const }] : []),
    ...(weak.length ? [{ id: "weak", label: t.weakSet, own: { pick: Object.fromEntries(weak.map((w) => [w.item.id, 2])) }, pace: "none" as const }] : []),
  ];
  /** What a ready one comes to: "12 questions, 60 marks". */
  const about = (pick: Record<string, number>) => {
    const has = items.filter((i) => pick[i.id]);
    return t.total.replace("{q}", n(has.reduce((x, i) => x + pick[i.id], 0))).replace("{m}", n(has.reduce((x, i) => x + pick[i.id] * worthIn(i, own), 0)));
  };
  const take = (o: Own) => {
    setOwn({ ...o, pick: Object.fromEntries(Object.entries(o.pick).filter(([id]) => known.has(id))) });
    setPace(o.minutes === null ? "none" : "mine");
    if (o.minutes) setMine(o.minutes);
    go(3);
  };
  const go = (s: number) => {
    setStep(s);
    if (matchMedia("(max-width: 1023px)").matches) window.scrollTo({ top: 0 });
  };
  const keep = () => {
    const label = name.trim();
    if (!label) return;
    const rest = kept.filter((s) => s.name !== label);
    if (rest.length >= MAX_SETUPS) return void toast(t.keepFull);
    set({ setups: [...rest, { name: label, own: packOwn(full) }] });
    setName("");
    toast(t.kept);
  };
  const drop = async (label: string) => {
    if (await confirmNow({ title: t.dropTitle, text: `${label}. ${t.dropText}`, confirmLabel: t.dropYes, icon: <Trash2 className="size-5" /> }, locale)) set({ setups: kept.filter((s) => s.name !== label) });
  };
  const total = size.sets ? `${t.total.replace("{q}", n(size.sets)).replace("{m}", n(size.marks))}, ${minutes ? t.totalTime.replace("{t}", n(minutes)) : t.noTime}` : wanted ? t.empty : t.pickFirst;

  const Go = enrolled === false ? (
    <EnrolButton locale={locale} className="h-12 bg-go text-white" />
  ) : (
    <button type="button" data-own-start disabled={!size.sets || !!busy} onClick={() => void start("own", { own: packOwn(full) })} className={cn(btn, "bg-go text-white")}>
      {busy && <Loader2 className="size-5 animate-spin" />}
      {busy ? t.starting : t.start}
    </button>
  );
  const part = (k: number, title: string, body: ReactNode) => (
    <section aria-label={title} className={cn("flex flex-col gap-4", step !== k && "max-lg:hidden")} data-step={k}>
      <h2 className="text-lg font-bold max-lg:sr-only">{title}</h2>
      {body}
    </section>
  );
  const names = [t.s1, t.s2, t.s3];
  const tile = (on: boolean) => cn("flex min-h-[4.25rem] w-full flex-col justify-center rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.98]", on ? "border-foreground bg-card ring-1 ring-foreground" : "border-border bg-card hover:border-foreground/40");
  const row = (title: string, body: ReactNode) => (
    <div role="group" aria-label={title}>
      <p className="mb-2 text-[15px] font-bold">{title}</p>
      <div className="flex flex-wrap gap-2">{body}</div>
    </div>
  );

  return (
    <div className="flex flex-col gap-7" data-own-exam>
      <ol className="grid grid-cols-3 gap-2 lg:hidden">
        {names.map((x, i) => (
          <li key={x}>
            <button type="button" disabled={i > 0 && !wanted} aria-current={step === i + 1 ? "step" : undefined} onClick={() => go(i + 1)} className={cn("flex min-h-11 w-full flex-col gap-1.5 text-left text-[13px] font-semibold leading-tight", step !== i + 1 && "text-muted-foreground")}>
              <span aria-hidden className={cn("h-1 w-full rounded-full", step >= i + 1 ? "bg-foreground" : "bg-border")} />
              <span className="flex items-center gap-1">{step > i + 1 && <Check className="size-3.5 shrink-0" />}{x}</span>
            </button>
          </li>
        ))}
      </ol>
      {part(1, t.s1, (
        <>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label={t.ready}>
            {ready.map((r) => {
              const on = samePick(r.own.pick!);
              return (
                <li key={r.id}>
                  <button type="button" aria-pressed={on} onClick={() => (change({ source: "all", level: 0, ...r.own }), setPace(r.pace))} className={tile(on)}>
                    <span className="text-[15px] font-bold leading-snug">{r.label}</span>
                    <span className="mt-0.5 text-[13px] text-muted-foreground">{about(r.own.pick!)}</span>
                  </button>
                </li>
              );
            })}
            {kept.map((s) => {
              const o = unpackOwn(s.own);
              return (
                <li key={`k-${s.name}`} className="relative">
                  <button type="button" disabled={!o} aria-label={s.name} onClick={() => o && take(o)} className={cn(tile(!!o && samePick(o.pick)), "pr-11")}>
                    <span className="w-full truncate text-[15px] font-bold leading-snug">{s.name}</span>
                    <span className="mt-0.5 text-[13px] text-muted-foreground">{o ? about(o.pick) : ""}</span>
                  </button>
                  <button type="button" aria-label={t.drop.replace("{x}", s.name)} onClick={() => void drop(s.name)} className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:text-foreground"><Trash2 className="size-4" /></button>
                </li>
              );
            })}
          </ul>
          {groups.map((g) => {
            const has = g.items.filter((i) => own.pick[i.id]);
            return (
              <div key={g.id} className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
                <div className="flex items-center justify-between gap-3 pl-1">
                  <h3 className="min-w-0 font-bold">{g.name} {has.length > 0 && <span className="text-sm font-semibold text-muted-foreground">{about(Object.fromEntries(has.map((i) => [i.id, own.pick[i.id]])))}</span>}</h3>
                  {has.length === g.items.length ? (
                    <button type="button" onClick={() => change({ pick: { ...own.pick, ...Object.fromEntries(g.items.map((i) => [i.id, 0])) } })} className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold hover:bg-muted">{t.none}</button>
                  ) : (
                    <button type="button" onClick={() => change({ pick: { ...own.pick, ...Object.fromEntries(g.items.map((i) => [i.id, own.pick[i.id] || 1])) } })} className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold hover:bg-muted">{t.oneEach}</button>
                  )}
                </div>
                <ul className="mt-1 grid gap-2 sm:grid-cols-2">
                  {g.items.map((i) => {
                    const c = own.pick[i.id] ?? 0;
                    return (
                      <li key={i.id} data-pick={i.id} className={cn("flex min-h-[3.75rem] items-center gap-1 rounded-2xl border py-1.5 pl-3.5 pr-1.5 transition-colors", c ? "border-foreground/60 bg-muted/60" : "border-border")}>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold leading-snug">{i.unit}</span>
                          <span className="block text-[13px] text-muted-foreground">{t.marks.replace("{n}", n(worthIn(i, own)))}</span>
                        </span>
                        {c > 0 && (
                          <>
                            <button type="button" aria-label={t.less.replace("{x}", itemName(i))} onClick={() => pick(i.id, -1)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-foreground/10"><Minus className="size-5" /></button>
                            <output className="w-5 shrink-0 text-center font-bold tabular-nums">{n(c)}</output>
                          </>
                        )}
                        <button type="button" disabled={c >= MAX_EACH || wanted >= MAX_SETS} aria-label={t.more.replace("{x}", itemName(i))} onClick={() => pick(i.id, 1)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-foreground/10 disabled:opacity-40"><Plus className="size-5" /></button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </>
      ))}
      {part(2, t.s2, (
        <div className={cn(card, "grid gap-5 sm:grid-cols-2")}>
          {row(t.source, SOURCES.map((s) => <button key={s} type="button" aria-pressed={own.source === s} onClick={() => change({ source: s })} className={chip(own.source === s)}>{t.sources[s]}</button>))}
          {row(t.level, ([0, 1, 2, 3] as Level[]).map((l) => <button key={l} type="button" aria-pressed={own.level === l} onClick={() => change({ level: l })} className={chip(own.level === l)}>{t.levels[l]}</button>))}
          {items.some((i) => i.parts) && row(PARTS_TEXT[locale].which1, PARTS_ASKED.map((a) => <button key={a} type="button" aria-pressed={(own.asked ?? "all") === a} onClick={() => change({ asked: a })} className={chip((own.asked ?? "all") === a)}>{a === "all" ? PARTS_TEXT[locale].askedAll : PARTS_TEXT[locale].asked[a]}</button>))}
          {row(t.time, (
            <>
              {(["board", "slow", "mine", "none"] as const).map((p) => <button key={p} type="button" aria-pressed={pace === p} onClick={() => (p === "mine" && minutes && setMine(minutes), setPace(p))} className={chip(pace === p)}>{{ board: t.boardTime, slow: t.slowTime, mine: t.myTime, none: t.noTime }[p]}</button>)}
              {pace === "mine" && (
                <label className="inline-flex items-center gap-2 text-[15px]">
                  <input type="number" inputMode="numeric" min={1} max={MAX_MINUTES} value={mine || ""} onChange={(e) => setMine(Number(e.target.value))} className="h-11 w-24 rounded-2xl border border-border bg-background px-3 text-center text-base font-bold tabular-nums" /> {t.minutes}
                </label>
              )}
            </>
          ))}
          {row(t.show, (["end", "each"] as const).map((s) => <button key={s} type="button" aria-pressed={own.show === s} onClick={() => change({ show: s })} className={chip(own.show === s)}>{t.shows[s]}</button>))}
        </div>
      ))}
      {part(3, t.s3, (
        <div className={cn(card, "flex flex-col gap-4")}>
          <ul className="text-[15px] lg:hidden">
            {items.filter((i) => own.pick[i.id]).map((i) => (
              <li key={i.id} className="flex justify-between gap-3 border-b border-border py-2 last:border-b-0">
                <span>{i.unit}</span>
                <span className="shrink-0 font-semibold tabular-nums">{n(own.pick[i.id])} × {n(worthIn(i, own))}</span>
              </li>
            ))}
          </ul>
          <p className="text-[15px]">{t.sources[own.source]}, {t.levels[own.level]}, {t.resultsWhen.replace("{x}", t.shows[own.show].toLowerCase())}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <form onSubmit={(e) => (e.preventDefault(), keep())} className="flex gap-2">
              <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label={t.keep} placeholder={t.keepName} className="h-12 min-w-0 flex-1 rounded-2xl border border-border bg-background px-3 text-base" />
              <button type="submit" disabled={!name.trim() || !wanted} aria-label={t.keep} className={cn(btn, "bg-muted px-4")}><Save className="size-5" /></button>
            </form>
            <button type="button" disabled={!wanted} onClick={() => shareLink({ url: link, text: `${t.ownTitle}: ${about(own.pick)}`, note: t.sendText }, locale)} className={cn(btn, "bg-muted")}><Share2 className="size-5" /> {t.send}</button>
          </div>
        </div>
      ))}

      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-20 sm:bottom-16">
        <div className="rounded-3xl border border-border bg-card p-3 shadow-soft lg:flex lg:items-center lg:gap-4 lg:pl-5">
          <div className="min-w-0 flex-1">
          <p aria-live="polite" className="px-1 text-[15px] font-bold" data-own-total>{total}</p>
          {size.short > 0 && size.sets > 0 && <p className="px-1 text-[13px] text-muted-foreground">{t.short.replace("{n}", n(size.short))}</p>}
          {err && <p role="alert" className="mt-2 rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
          </div>
          <div className="mt-2 flex gap-2 lg:mt-0">
            {step > 1 && <button type="button" onClick={() => go(step - 1)} aria-label={t.back} className={cn(btn, "bg-muted px-4 lg:hidden")}><ArrowLeft className="size-5" /></button>}
            {step < 3 && <button type="button" disabled={!wanted} onClick={() => go(step + 1)} className={cn(btn, "flex-1 bg-foreground text-background lg:hidden")}>{t.next} <ArrowRight className="size-5" /></button>}
            <span className={cn("flex-1 [&>button]:w-full lg:flex-none", step < 3 && "max-lg:hidden")}>{Go}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
