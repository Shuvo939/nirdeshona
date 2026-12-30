"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import { ArrowLeftRight, ChevronDown, ChevronUp, Eraser } from "@/components/icons";
import { confirmNow } from "@/components/ui/confirm";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { diff, sumOf, type Part } from "@/lib/tools/writing/diff";
import { cn } from "@/lib/utils";

import { fill, iconBtn } from "../base/parts";
import { useStored } from "../ui";
import { card, Pick, toggle, useTextFile } from "./parts";

const isPair = (v: unknown) => !!v && typeof (v as { a: unknown }).a === "string" && typeof (v as { b: unknown }).b === "string";
const TINT = { add: "bg-emerald-500/20 decoration-emerald-700 dark:decoration-emerald-300", del: "bg-red-500/15 line-through decoration-red-700/70 dark:decoration-red-300/70" };

/** What changed between two texts, word by word, together or side by side. */
export function CompareStudio({ locale, L }: { locale: Locale; L: TextStudioText }) {
  const D = L.df;
  const [pair, setPair, ready] = useStored("nd.mine.compare.v1", { a: "", b: "" }, isPair);
  const [how, setHow] = useStored("nd.tools.compare.v1", { anyCase: false, noMarks: false, side: false }, (v) => !!v && typeof v === "object");
  const now = useDeferredValue(pair);
  const parts = useMemo(() => (now.a.trim() && now.b.trim() ? diff(now.a, now.b, how) : null), [now, how]);
  const sum = useMemo(() => parts && sumOf(parts), [parts]);
  const [at, setAt] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const n = (v: number) => formatNumber(v, locale);
  const step = (d: number) => sum && sum.changes && setAt((at + d + sum.changes) % sum.changes);
  useEffect(() => {
    if (at < 0) return;
    for (const el of box.current?.querySelectorAll<HTMLElement>("[data-change]") ?? []) el.toggleAttribute("data-here", el.dataset.change === String(at));
    box.current?.querySelector(`[data-change="${at}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [at]);
  const fileA = useTextFile(L, (o) => setPair((p) => ({ ...p, a: o.text })));
  const fileB = useTextFile(L, (o) => setPair((p) => ({ ...p, b: o.text })));
  const clear = async () => {
    if (await confirmNow({ title: D.clearAsk, confirmLabel: L.clear }, locale)) {
      setPair({ a: "", b: "" });
      setAt(-1);
    }
  };
  /** Each part with the number of its change; a word taken for another is one. */
  const shown = useMemo(() => {
    let k = -1;
    return (parts ?? []).map((p, i, all) => {
      if (p.kind !== "same" && !(p.kind === "add" && all[i - 1]?.kind === "del")) k++;
      return { ...p, k: p.kind === "same" ? -1 : k };
    });
  }, [parts]);
  const words = (skip?: Part["kind"]) =>
    shown.filter((p) => p.kind !== skip).map((p, i) =>
      p.kind === "same" ? <span key={i}>{p.text}</span> : (
        <span key={i} data-change={p.k} className={cn("scroll-my-32 rounded-sm px-0.5 data-here:outline-2 data-here:outline-foreground", TINT[p.kind])}>
          <span className="sr-only">{p.kind === "add" ? D.addMark : D.delMark}: </span>
          {p.text.replace(/\n/g, "↵\n")}
        </span>
      ),
    );
  const sheet = "min-w-0 whitespace-pre-wrap break-words p-4 text-[1.05rem] leading-loose sm:p-6";
  return (
    <div data-compare data-ready={ready || undefined} className="flex flex-col gap-3 lg:gap-4">
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        {([["a", D.before, fileA], ["b", D.after, fileB]] as const).map(([k, name, file]) => (
          <section key={k} className={cn(card, "flex min-w-0 flex-col", file.over && "ring-2 ring-foreground/40")} {...file.drop}>
            <header className="flex items-center border-b border-border p-1.5 pl-4">
              <h2 className="mr-auto text-sm font-semibold">{name}</h2>
              {file.button}
              {k === "b" && <button type="button" className={iconBtn} disabled={!pair.a && !pair.b} onClick={() => setPair({ a: pair.b, b: pair.a })} aria-label={D.swap} title={D.swap}><ArrowLeftRight className="size-5" /></button>}
              {k === "b" && <button type="button" className={iconBtn} disabled={!pair.a && !pair.b} onClick={() => void clear()} aria-label={L.clear} title={L.clear}><Eraser className="size-5" /></button>}
            </header>
            <textarea data-side={k} value={pair[k]} onChange={(e) => setPair({ ...pair, [k]: e.target.value })} placeholder={D.place} aria-label={name} className="min-h-36 w-full flex-1 resize-y bg-transparent p-4 text-base leading-relaxed outline-none placeholder:text-muted-foreground lg:min-h-44" />
          </section>
        ))}
      </div>
      <section className={cn(card, "min-w-0")}>
        <div className="sticky top-(--header-h) z-10 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-t-3xl border-b border-border bg-card p-2.5">
          <Pick label={D.one} value={how.side ? "two" : "one"} options={[["one", D.one], ["two", D.two]]} onChange={(v) => setHow({ ...how, side: v === "two" })} />
          <label className={toggle}><input type="checkbox" className="size-4 accent-foreground" checked={how.anyCase} onChange={(e) => setHow({ ...how, anyCase: e.target.checked })} /> {D.anyCase}</label>
          <label className={toggle}><input type="checkbox" className="size-4 accent-foreground" checked={how.noMarks} onChange={(e) => setHow({ ...how, noMarks: e.target.checked })} /> {D.noMarks}</label>
          {!!sum?.changes && (
            <span className="ml-auto flex">
              <button type="button" className={iconBtn} onClick={() => step(at < 0 ? 0 : -1)} aria-label={D.prev} title={D.prev}><ChevronUp className="size-5" /></button>
              <button type="button" className={iconBtn} onClick={() => step(1)} aria-label={D.next} title={D.next}><ChevronDown className="size-5" /></button>
            </span>
          )}
        </div>
        {!sum ? (
          <div className="p-6 text-center">
            <p className="text-muted-foreground">{D.both}</p>
            {!pair.a && !pair.b && <button type="button" onClick={() => setPair({ a: "নদীর ধারে আমাদের ছোট গ্রাম। বর্ষায় চারদিক পানিতে ভরে যায়।", b: "নদীর পাশে আমাদের ছোট্ট গ্রাম। বর্ষায় চারদিক পানিতে ভরে যায়, তখন নৌকাই ভরসা।" })} className="mt-2 min-h-11 rounded-xl px-4 text-sm font-semibold hover:bg-muted">{D.example}</button>}
          </div>
        ) : (
          <>
            <p data-sum aria-live="polite" className="flex flex-wrap gap-x-5 gap-y-1 px-4 pt-4 text-sm font-semibold tabular-nums sm:px-6">
              {sum.changes ? (
                <>
                  <span>{fill(D.alike, { n: n(sum.alike) })}</span>
                  <span>{fill(D.changes, { n: n(sum.changes) })}</span>
                  <span className={cn("rounded-sm px-1", TINT.add)}>{fill(D.added, { n: n(sum.added) })}</span>
                  <span className="rounded-sm bg-red-500/15 px-1">{fill(D.removed, { n: n(sum.removed) })}</span>
                </>
              ) : (
                <span className="text-success">{D.same}</span>
              )}
            </p>
            <div ref={box} data-diff>
              {how.side ? (
                <div className="grid divide-border max-lg:divide-y lg:grid-cols-2 lg:divide-x">
                  <div className={sheet}>{words("add")}</div>
                  <div className={sheet}>{words("del")}</div>
                </div>
              ) : (
                <div className={sheet}>{words()}</div>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
