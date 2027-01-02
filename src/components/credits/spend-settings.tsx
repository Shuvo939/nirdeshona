"use client";

import { useEffect, useRef, useState } from "react";

import { toast } from "@/components/community/toast";
import { onSpend, readSpend, saveSpend, standsNow, type Spend } from "@/lib/browser/spend";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import { creditText, standsText } from "@/lib/i18n/credits";
import { cn } from "@/lib/utils";

const UP_TO = [0, 5, 10, 20];
const LIMITS = { perDay: [null, 10, 20, 50, 100], perMonth: [null, 100, 300, 600, 1000] } as const;
type Part = Partial<Pick<Spend, "upTo" | "perDay" | "perMonth">>;

/**
 * When Disha may spend without asking, and the person's own ceilings. Saved as you choose. `first` is
 * only what the page was made with: it is read again at once and whenever the page is looked at, and a
 * press is always sent, also on the one that looks chosen (it may have been changed elsewhere since).
 */
export function SpendSettings({ lang, first, className }: { lang: Locale; first: Spend; className?: string }) {
  const T = creditText(lang).spend;
  const [v, setV] = useState<Spend>(first);
  const [state, setState] = useState<"ok" | "saving" | "failed" | "unread">("ok");
  /** Only the newest request may change what is shown. */
  const turn = useRef(0);

  useEffect(() => {
    const read = async () => {
      if (document.visibilityState !== "visible") return;
      const me = ++turn.current;
      const now = await readSpend();
      if (me !== turn.current) return;
      if (now) setV(now);
      setState(now ? "ok" : "unread");
    };
    void read();
    const off = onSpend((now) => (turn.current++, setV(now), setState("ok")));
    document.addEventListener("visibilitychange", read);
    window.addEventListener("focus", read);
    return () => {
      turn.current++;
      off();
      document.removeEventListener("visibilitychange", read);
      window.removeEventListener("focus", read);
    };
  }, []);

  const save = async (part: Part) => {
    const me = ++turn.current;
    setState("saving");
    const now = await saveSpend(part);
    if (now) return toast(T.saved);
    // What stands is what the server says, not what was on the screen before.
    const real = await readSpend();
    if (me !== turn.current) return;
    if (real) setV(real);
    setState(real ? "failed" : "unread");
  };
  const n = (x: number) => formatNumber(x, lang);
  const stands = standsNow(v);
  const forNow = stands && stands.by !== "upto" ? stands : null;
  const unread = state === "unread";
  const look = { saving: state === "saving", unread };
  return (
    <section className={className ?? "rounded-3xl bg-card p-5 shadow-soft sm:p-6"} data-spend-settings={state} aria-busy={state === "saving"}>
      <h2 className="text-lg font-semibold">{T.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{T.note}</p>
      {(state === "failed" || unread) && (
        <p role="alert" className="mt-3 rounded-2xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
          {state === "failed" ? T.failed : T.unread}
        </p>
      )}
      {/* While something is allowed for a while, "every time" isn't what stands: pressing it takes that back. */}
      <Row label={T.upTo} options={UP_TO} now={forNow ? undefined : v.upTo} {...look} name={(x) => (x ? T.upToN.replace("{n}", n(x)) : T.ask)} onPick={(x) => void save({ upTo: x ?? 0 })} />
      {forNow && !unread && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 rounded-2xl bg-muted px-4 py-1 text-sm" data-spend-now={forNow.by}>
          <span className="py-2">{standsText(forNow, lang)}</span>
          <button type="button" onClick={() => void save({ upTo: 0 })} className="min-h-10 font-semibold underline underline-offset-2">
            {T.stop}
          </button>
        </p>
      )}
      <Row label={T.perDay} options={LIMITS.perDay} now={v.perDay} {...look} name={(x) => (x === null ? T.none : n(x))} onPick={(x) => void save({ perDay: x })} />
      <Row label={T.perMonth} options={LIMITS.perMonth} now={v.perMonth} {...look} name={(x) => (x === null ? T.none : n(x))} onPick={(x) => void save({ perMonth: x })} />
      <p className="mt-4 text-xs text-muted-foreground">{T.exams}</p>
    </section>
  );
}

function Row({ label, options, now, unread, saving, name, onPick }: { label: string; options: readonly (number | null)[]; /** undefined: none of these stands. */ now: number | null | undefined; unread: boolean; saving: boolean; name: (x: number | null) => string; onPick: (x: number | null) => void }) {
  return (
    <fieldset className="mt-5" disabled={saving}>
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {/* A number chosen elsewhere that isn't in the list is still shown. */}
        {(now === undefined || options.includes(now) ? options : [...options, now]).map((x) => (
          <button key={String(x)} type="button" aria-pressed={x === now && !unread} onClick={() => onPick(x)} className={cn("min-h-11 rounded-full border px-4 text-sm font-medium tabular-nums transition disabled:opacity-60", x === now && !unread ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
            {name(x)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
