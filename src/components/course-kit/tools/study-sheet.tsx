"use client";

import { useMemo, useState } from "react";

import { ArrowUpRight, Loader2, RotateCcw, Search, Shuffle } from "@/components/icons";
import { GroupTitle } from "@/components/course-kit/app-list";
import { M } from "@/components/course-kit/maths-text";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber } from "@/lib/i18n/config";
import type { SheetPart, StudySheet as Sheet, Term } from "@/lib/ict/study-sheet";
import { cn } from "@/lib/utils";

import { termMatches, useStudySheet, type ToolProps } from "./shared";
import { insideKit } from "@/lib/course-kit/kit";
import { useUnits } from "../unit-order";
import { useKit } from "../kit-context";

/** Every unit together. */
const ALL = -1;
const TABS = ["terms", "cards", "formula", "summary"] as const;
type Tab = (typeof TABS)[number];
const readKnown = (KNOWN: string): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KNOWN) ?? "[]") as string[];
  } catch {
    return [];
  }
};

/** Quick revision over any page: all terms, flashcards, formulas, and each lesson's key points, tricks and memory aids, by chapter. */
export default function StudySheet({ locale, T, close, onClose }: ToolProps) {
  const kit = useKit();
  const units = useUnits();
  const sheet = useStudySheet();
  const unit = insideKit(kit, location.pathname)?.[0];
  const here = Object.values(sheet?.lessons ?? {}).find((l) => l.path.split("/")[2] === unit)?.c ?? ALL;
  const [picked, setPicked] = useState<number | null>(null);
  const ch = picked ?? here;
  const [tab, setTab] = useState<Tab>("terms");
  const n = (x: number) => formatNumber(x, locale);
  return (
    <Overlay open onClose={onClose} side="full" title={T.study} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      <div className="sticky top-0 z-10 flex flex-col gap-2 border-b border-border bg-[var(--canvas)] px-4 py-3">
        <div role="tablist" aria-label={T.study} className="grid grid-cols-4 gap-1 rounded-2xl bg-muted p-1">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("h-10 rounded-xl px-1 text-sm font-semibold transition", tab === t ? "bg-card shadow-soft dark:bg-white/15" : "text-muted-foreground")}>
              {T.studyTabs[t]}
            </button>
          ))}
        </div>
        <div className="nd-scroll-thin flex gap-1.5 overflow-x-auto" role="group" aria-label={T.chapter}>
          {[ALL, ...units.groups(kit.units.map((_, i) => ({ n: i + kit.first }))).flatMap((g) => g.units.map((x) => x.n))].map((c) => (
            <button key={c} type="button" aria-pressed={ch === c} onClick={() => setPicked(c)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold", ch === c ? "bg-foreground text-background" : "bg-card")}>
              {c !== ALL ? (units.name(c, locale) ?? T.chapterN.replace("{n}", n(units.no(c)))) : T.all}
            </button>
          ))}
        </div>
      </div>
      {!sheet ? (
        <p className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-muted-foreground" /></p>
      ) : tab === "terms" ? (
        <Terms key={ch} sheet={sheet} ch={ch} T={T} locale={locale} onClose={onClose} />
      ) : tab === "cards" ? (
        <Cards key={ch} terms={inChapter(sheet, sheet.terms, ch)} T={T} n={n} />
      ) : (
        <Parts sheet={sheet} parts={inChapter(sheet, sheet.parts, ch).filter((p) => (tab === "formula") === (p.kind === "formula"))} T={T} locale={locale} onClose={onClose} />
      )}
    </Overlay>
  );
}
const inChapter = <X extends { k: string }>(sheet: Sheet, list: X[], ch: number) => (ch !== ALL ? list.filter((x) => sheet.lessons[x.k]?.c === ch) : list);

function LessonLink({ sheet, k, locale, onClose }: { sheet: Sheet; k: string; locale: string; onClose: () => void }) {
  const l = sheet.lessons[k];
  if (!l) return null;
  return (
    <Link href={`/${locale}${l.path}`} onClick={onClose} className="inline-flex min-h-8 items-center gap-1 text-[13px] font-semibold text-muted-foreground hover:text-foreground">
      {l.title} <ArrowUpRight className="size-3.5 shrink-0" />
    </Link>
  );
}

function Terms({ sheet, ch, T, locale, onClose }: { sheet: Sheet; ch: number; T: ToolProps["T"]; locale: string; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [max, setMax] = useState(40);
  const list = termMatches(inChapter(sheet, sheet.terms, ch), q);
  return (
    <div className="flex flex-col gap-3 px-4 pb-8 pt-4">
      <label className="flex items-center gap-2.5 rounded-2xl bg-card px-4 shadow-soft">
        <Search className="size-5 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.findTerm} aria-label={T.findTerm} className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none" />
      </label>
      {list.length === 0 && <p className="py-8 text-center text-muted-foreground">{T.nothing}</p>}
      <dl className="divide-y divide-border rounded-2xl bg-card shadow-soft empty:hidden">
        {list.slice(0, max).map((t) => (
          <div key={t.t} className="px-4 py-3.5">
            <dt className="font-bold leading-snug">
              {t.t} {t.e && <span className="text-sm font-semibold text-muted-foreground">({t.e})</span>}
            </dt>
            <dd className="mt-1 text-[15px] leading-relaxed">
              <M>{t.d}</M>
              <span className="block"><LessonLink sheet={sheet} k={t.k} locale={locale} onClose={onClose} /></span>
            </dd>
          </div>
        ))}
      </dl>
      {list.length > max && (
        <button type="button" onClick={() => setMax((m) => m + 60)} className="h-11 rounded-full bg-card font-semibold shadow-soft">
          {T.showMore}
        </button>
      )}
    </div>
  );
}

/** One term at a time: think, turn the card, say whether it was known. The known ones rest until "start again". */
function Cards({ terms, T, n }: { terms: Term[]; T: ToolProps["T"]; n: (x: number) => string }) {
  const KNOWN = `${useKit().store}.known`;
  const [known, setKnown] = useState<string[]>(() => readKnown(KNOWN));
  const [turned, setTurned] = useState(false);
  const [queue, setQueue] = useState<string[]>(() => {
    const k = new Set(readKnown(KNOWN));
    return terms.filter((t) => !k.has(t.t)).map((t) => t.t);
  });
  const by = useMemo(() => new Map(terms.map((t) => [t.t, t])), [terms]);
  const t = by.get(queue[0]);
  const save = (v: string[]) => {
    setKnown(v);
    try {
      localStorage.setItem(KNOWN, JSON.stringify(v));
    } catch {
      /* private mode */
    }
  };
  const answer = (ok: boolean) => {
    const [first, ...rest] = queue;
    if (ok) save([...known, first]);
    // Not known: it comes back a few cards later.
    setQueue(ok ? rest : [...rest.slice(0, 4), first, ...rest.slice(4)]);
    setTurned(false);
  };
  const again = () => {
    save(known.filter((k) => !by.has(k)));
    setQueue(terms.map((x) => x.t));
    setTurned(false);
  };
  const learnt = terms.length - queue.length;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4 pb-8 pt-5">
      <div className="flex items-center gap-3 text-sm font-semibold">
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-success transition-[width]" style={{ width: `${terms.length ? (learnt / terms.length) * 100 : 0}%` }} /></span>
        <span className="tabular-nums">{n(learnt)}/{n(terms.length)}</span>
        <button type="button" onClick={() => (setQueue((q) => [...q].sort(() => Math.random() - 0.5)), setTurned(false))} aria-label={T.shuffle} title={T.shuffle} className="grid size-10 place-items-center rounded-full bg-card shadow-soft">
          <Shuffle className="size-4" />
        </button>
      </div>
      {t ? (
        <>
          <button type="button" onClick={() => setTurned((v) => !v)} aria-live="polite" className="grid min-h-72 place-items-center rounded-3xl bg-card p-6 text-center shadow-soft transition active:scale-[0.99]">
            {turned ? (
              <span className="text-left text-[17px] leading-relaxed"><M>{t.d}</M></span>
            ) : (
              <span>
                <span className="block font-display text-3xl font-bold leading-tight">{t.t}</span>
                {t.e && <span className="mt-2 block text-muted-foreground">{t.e}</span>}
                <span className="mt-6 block text-sm text-muted-foreground">{T.turnCard}</span>
              </span>
            )}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => answer(false)} className="h-12 rounded-2xl bg-card font-semibold shadow-soft">{T.notKnown}</button>
            <button type="button" onClick={() => answer(true)} className="h-12 rounded-2xl bg-go font-semibold text-white">{T.known}</button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-card p-8 text-center shadow-soft">
          <p className="text-lg font-bold">{terms.length ? T.allKnown : T.nothing}</p>
          {terms.length > 0 && (
            <button type="button" onClick={again} className="inline-flex h-11 items-center gap-2 rounded-full bg-muted px-5 font-semibold">
              <RotateCcw className="size-4" /> {T.startAgain}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Parts({ sheet, parts, T, locale, onClose }: { sheet: Sheet; parts: SheetPart[]; T: ToolProps["T"]; locale: string; onClose: () => void }) {
  const lessons = [...new Set(parts.map((p) => p.k))];
  return (
    <div className="flex flex-col gap-5 px-4 pb-8 pt-4">
      {lessons.length === 0 && <p className="py-8 text-center text-muted-foreground">{T.nothing}</p>}
      {lessons.map((k) => (
        <section key={k} className="[contain-intrinsic-size:auto_16rem] [content-visibility:auto]">
          <GroupTitle><LessonLink sheet={sheet} k={k} locale={locale} onClose={onClose} /></GroupTitle>
          <div className="divide-y divide-border rounded-2xl bg-card shadow-soft">
            {parts.filter((p) => p.k === k).map((p, i) => (
              <div key={i} className="px-4 py-3.5">
                {(p.title || p.kind !== "keys") && <p className="text-[13px] font-bold text-muted-foreground">{p.title || (p.kind === "memory" ? T.memory : T.tricks)}</p>}
                {p.kind === "formula" ? (
                  <p className="nd-scroll-thin mt-1 overflow-x-auto whitespace-nowrap py-0.5 text-lg font-semibold"><M>{p.items[0]}</M></p>
                ) : p.items.length === 1 ? (
                  <p className="mt-1 leading-relaxed"><M>{p.items[0]}</M></p>
                ) : (
                  <ul className="mt-1 list-disc space-y-1 pl-5 leading-relaxed marker:text-muted-foreground">
                    {p.items.map((x, j) => <li key={j}><M>{x}</M></li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
