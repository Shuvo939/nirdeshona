"use client";

import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";

import { toast } from "@/components/community/toast";
import { ArrowLeft, ArrowRight, Loader2, Minus, Plus, Save, Share2, Trash2 } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { MAX_EACH, MAX_MINUTES, MAX_SETS, minutesFor, packOwn, quickPick, sizeOf, SOURCES, unpackOwn, weakest, type Level, type Own } from "@/lib/course-kit/own-exam";
import { CENTRE } from "@/lib/i18n/exam-centre";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { MAX_SETUPS } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import { useStartPaper } from "./board-check";
import { useTried, type CentreItem } from "./exam-centre";
import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { useCoursePrefs } from "./prefs";
import { EnrolButton } from "./pro-gate";

export type OwnGroup = { id: string; name: string; items: CentreItem[] };
type Pace = "board" | "slow" | "mine" | "none";

const card = "rounded-3xl bg-card p-4 shadow-soft sm:p-5";
const chip = (on: boolean) => cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition active:scale-95", on ? "border-foreground bg-foreground text-background" : "border-border bg-card");
const btn = "inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-[15px] font-semibold transition active:scale-95 disabled:opacity-50";

/** Sends a link the phone's own way, or copies it. */
export async function sendLink(url: string, copied: string) {
  const full = new URL(url, location.href).href;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) return void navigator.share({ url: full }).catch(() => {});
  await navigator.clipboard.writeText(full).then(() => toast(copied), () => {});
}

/**
 * An exam of the learner's own (docs/EXAMS.md, 2.3), or the one a friend sent. The address may bring a choice (?q=…, lib/course-kit/own-exam.ts)
 * or the very questions of a friend's exam (?same=slug,slug&t=minutes&r=end).
 */
export function OwnExam({ groups, locale }: { groups: OwnGroup[]; locale: Locale }) {
  const q = useSearchParams();
  const items = groups.flatMap((g) => g.items);
  const same = (q.get("same") ?? "").split(",").filter(Boolean).slice(0, MAX_SETS);
  const [alone, setAlone] = useState(false);
  if (same.length && !alone) return <Friend slugs={same} items={items} minutes={Math.min(MAX_MINUTES, Number(q.get("t")) || 0) || null} show={q.get("r") === "each" ? "each" : "end"} onOwn={() => setAlone(true)} locale={locale} />;
  return <Builder key={q.get("q") ?? ""} groups={groups} items={items} first={unpackOwn(q.get("q"))} locale={locale} />;
}

function Friend({ slugs, items, minutes, show, onOwn, locale }: { slugs: string[]; items: CentreItem[]; minutes: number | null; show: "end" | "each"; onOwn: () => void; locale: Locale }) {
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
        <p className="mt-1 text-[15px]">{!all ? t.badLink : shut ? t.pro : t.friendText.replace("{q}", n(slugs.length)).replace("{m}", n(found.reduce((s, f) => s + f.i.worth, 0)))} {all && !shut && (minutes ? t.totalTime.replace("{t}", n(minutes)) : t.noTime)}</p>
        {all && <p lang="en" className="mt-1 text-sm text-muted-foreground">{[...new Set(found.map((f) => f.i.name))].join(", ")}</p>}
      </div>
      {err && <p role="alert" className="rounded-2xl bg-danger-soft px-3 py-2 text-sm">{err}</p>}
      <div className="flex flex-wrap gap-2">
        {all && !shut && (enrolled === false ? <EnrolButton locale={locale} /> : (
          <button type="button" disabled={!!busy} onClick={() => void start("same", { same: slugs, minutes, show })} className={cn(btn, "bg-go text-white")}>{busy ? <Loader2 className="size-5 animate-spin" /> : null}{busy ? t.starting : t.start}</button>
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
  const minutes = pace === "none" ? null : pace === "mine" ? Math.max(1, Math.min(MAX_MINUTES, mine || 1)) : minutesFor(size.marks, pace === "slow" ? 1.5 : 1);
  const full: Own = { ...own, minutes };
  const link = `/${locale}${kit.path}/tests/own?q=${encodeURIComponent(packOwn(full))}`;

  const one = (list: CentreItem[]) => Object.fromEntries(list.map((i) => [i.id, 1]));
  const sum = (list: CentreItem[]) => list.reduce((s, i) => s + i.worth, 0);
  const weak = weakest(items, tried, 3);
  const quick = quickPick(items, tried, 30);
  const samePick = (p: Record<string, number>) => JSON.stringify(Object.entries(p).filter(([, x]) => x).sort()) === JSON.stringify(Object.entries(own.pick).filter(([, x]) => x).sort());
  const ready: { id: string; label: string; own: Partial<Own>; pace: Pace }[] = [
    ...groups.map((g) => ({ id: g.id, label: t.only.replace("{x}", g.name).replace("{n}", n(sum(g.items))), own: { pick: one(g.items) }, pace: "board" as const })),
    ...(Object.keys(quick).length ? [{ id: "today", label: t.today, own: { pick: quick }, pace: "board" as const }] : []),
    ...(weak.length ? [{ id: "weak", label: t.weakSet, own: { pick: Object.fromEntries(weak.map((w) => [w.item.id, 2])) }, pace: "none" as const }] : []),
  ];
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
    <EnrolButton locale={locale} className="h-12" />
  ) : (
    <button type="button" data-own-start disabled={!size.sets || !!busy} onClick={() => void start("own", { own: packOwn(full) })} className={cn(btn, "bg-go text-white")}>
      {busy && <Loader2 className="size-5 animate-spin" />}
      {busy ? t.starting : t.start}
    </button>
  );
  const part = (k: number, title: string, body: ReactNode) => (
    <section aria-label={title} className={cn("flex flex-col gap-4", step !== k && "max-lg:hidden")} data-step={k}>
      <h2 className="flex items-baseline gap-2 text-lg font-bold"><span className="text-sm font-semibold text-muted-foreground lg:hidden">{t.step.replace("{a}", n(k))}</span>{title}</h2>
      {body}
    </section>
  );
  const row = (title: string, body: ReactNode) => (
    <div role="group" aria-label={title}>
      <p className="mb-2 text-[15px] font-bold">{title}</p>
      <div className="flex flex-wrap gap-2">{body}</div>
    </div>
  );

  return (
    <div className="flex flex-col gap-7" data-own-exam>
      {part(1, t.s1, (
        <>
          <div>
            <p className="mb-2 text-sm font-semibold text-muted-foreground">{t.ready}</p>
            <div className="flex flex-wrap gap-2">
              {ready.map((r) => <button key={r.id} type="button" aria-pressed={samePick(r.own.pick!)} onClick={() => (change({ source: "all", level: 0, ...r.own }), setPace(r.pace))} className={chip(samePick(r.own.pick!))}>{r.label}</button>)}
            </div>
          </div>
          {kept.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-muted-foreground">{t.mine}</p>
              <ul className="flex flex-wrap gap-2">
                {kept.map((s) => {
                  const o = unpackOwn(s.own);
                  return (
                    <li key={s.name} className="inline-flex items-center rounded-full border border-border bg-card">
                      <button type="button" disabled={!o} onClick={() => o && take(o)} className="min-h-11 max-w-56 truncate pl-4 pr-1 text-sm font-semibold">{s.name}</button>
                      <button type="button" aria-label={t.drop.replace("{x}", s.name)} onClick={() => void drop(s.name)} className="grid size-11 place-items-center text-muted-foreground"><Trash2 className="size-4" /></button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {groups.map((g) => (
              <div key={g.id} className="overflow-hidden rounded-3xl bg-card shadow-soft">
                <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
                  <h3 className="font-bold">{g.name}</h3>
                  {g.items.every((i) => own.pick[i.id]) ? (
                    <button type="button" onClick={() => change({ pick: { ...own.pick, ...Object.fromEntries(g.items.map((i) => [i.id, 0])) } })} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4">{t.none}</button>
                  ) : (
                    <button type="button" onClick={() => change({ pick: { ...own.pick, ...Object.fromEntries(g.items.map((i) => [i.id, own.pick[i.id] || 1])) } })} className="min-h-11 px-2 text-sm font-semibold underline underline-offset-4">{t.oneEach}</button>
                  )}
                </div>
                <ul>
                  {g.items.map((i) => {
                    const c = own.pick[i.id] ?? 0;
                    return (
                      <li key={i.id} data-pick={i.id} className="flex min-h-14 items-center gap-2 border-t border-border px-4 py-1.5 first:border-t-0">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold leading-snug">{i.unit}</span>
                          <span className="block text-[13px] text-muted-foreground">{t.marks.replace("{n}", n(i.worth))}</span>
                        </span>
                        <button type="button" disabled={!c} aria-label={t.less.replace("{x}", i.name)} onClick={() => pick(i.id, -1)} className="grid size-11 place-items-center rounded-full bg-muted disabled:opacity-40"><Minus className="size-5" /></button>
                        <output className={cn("w-7 text-center font-bold tabular-nums", !c && "text-muted-foreground")}>{n(c)}</output>
                        <button type="button" disabled={c >= MAX_EACH || wanted >= MAX_SETS} aria-label={t.more.replace("{x}", i.name)} onClick={() => pick(i.id, 1)} className="grid size-11 place-items-center rounded-full bg-muted disabled:opacity-40"><Plus className="size-5" /></button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </>
      ))}
      {part(2, t.s2, (
        <div className={cn(card, "flex flex-col gap-5")}>
          {row(t.source, SOURCES.map((s) => <button key={s} type="button" aria-pressed={own.source === s} onClick={() => change({ source: s })} className={chip(own.source === s)}>{t.sources[s]}</button>))}
          {row(t.level, ([0, 1, 2, 3] as Level[]).map((l) => <button key={l} type="button" aria-pressed={own.level === l} onClick={() => change({ level: l })} className={chip(own.level === l)}>{t.levels[l]}</button>))}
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
          <ul className="text-[15px]">
            {items.filter((i) => own.pick[i.id]).map((i) => (
              <li key={i.id} className="flex justify-between gap-3 border-b border-border py-2 last:border-b-0">
                <span>{i.unit}</span>
                <span className="shrink-0 font-semibold tabular-nums">{n(own.pick[i.id])} × {n(i.worth)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[15px]">{t.sources[own.source]}, {t.levels[own.level]}, {t.results.replace("{x}", t.shows[own.show].toLowerCase())}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <form onSubmit={(e) => (e.preventDefault(), keep())} className="flex gap-2">
              <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} aria-label={t.keep} placeholder={t.keepName} className="h-12 min-w-0 flex-1 rounded-2xl border border-border bg-background px-3 text-base" />
              <button type="submit" disabled={!name.trim() || !wanted} aria-label={t.keep} className={cn(btn, "bg-muted px-4")}><Save className="size-5" /></button>
            </form>
            <button type="button" disabled={!wanted} title={t.sendText} onClick={() => void sendLink(link, t.copied)} className={cn(btn, "bg-muted")}><Share2 className="size-5" /> {t.send}</button>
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
