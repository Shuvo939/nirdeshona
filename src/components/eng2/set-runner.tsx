"use client";

import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { useKit } from "@/components/course-kit/kit-context";
import { useCourseMe } from "@/components/course-kit/me";
import { blankSet, filledIn, SET_T, SetExplained, SetFields, WeakRules, type SetRules, type SetShape } from "@/components/eng2/set-fields";
import { ArrowRight, Check, Lightbulb, Loader2, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Hint } from "@/lib/course-kit/hint";
import type { LearnerState } from "@/lib/course-kit/learner";
import type { SetResult } from "@/lib/eng2/marking";
import type { BoxPhrase } from "@/lib/eng2/phrases";
import type { OpenSet } from "@/lib/eng2/set-text";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const HINT = {
  bn: { ask: "ইঙ্গিত", one: "আরও একটি আছে", look: "এটি দেখো", done: "ফাঁকা কিছু নেই। এবার উত্তর মেলাও।" },
  en: { ask: "Hint", one: "One more to find", look: "Look at", done: "Nothing is left empty. Check your answers now." },
};

type Result = SetResult & { saved: boolean; me?: LearnerState | null };

/**
 * One full set, written into the passage itself like an exam script. It is marked on the server
 * (/api/course/<course>/sets); every gap then shows its rule, its signal word and the lesson to go back to.
 */
export function SetRunner({ set, item, rules, box, base, lessons, next, locale }: { set: OpenSet & { slug: string }; item: SetShape["item"]; rules: SetRules; /** The phrases to choose from, printed above the passage. */ box?: BoxPhrase[]; base: string; /** Address of the module's page. */ lessons: string; next: string | null; locale: Locale }) {
  const t = SET_T[locale];
  const H = HINT[locale];
  const { user, status } = useAccount();
  const { take } = useCourseMe();
  const kit = useKit();
  const draft = `${kit.id}-set-${set.slug}`;
  const [given, setGiven] = useState<string[]>(() => blankSet(set, item));
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<Hint | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const n = (x: number) => formatNumber(x, locale);
  const show = () => requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  const loose = !!(item.hunt || item.marks);

  // What was written stays when the page is left by accident.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(draft) ?? "null") as unknown;
      if (Array.isArray(had) && (loose || had.length === set.cues.length) && had.every((x) => typeof x === "string")) queueMicrotask(() => setGiven(had as string[]));
    } catch {}
  }, [draft, loose, set.cues.length]);
  const write = (g: string[]) => {
    setGiven(g);
    setErr(null);
    setHint(null);
    try {
      localStorage.setItem(draft, JSON.stringify(g));
    } catch {}
  };
  const filled = filledIn(set, item, given);
  const send = async <T,>(more: { hint?: true }): Promise<T | null> => {
    setBusy(true);
    setErr(null);
    const r = await fetch(`${kit.api}/sets`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: set.slug, given, ...more }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as T | null) : null;
    setBusy(false);
    if (!j) setErr(r?.status === 429 ? t.slow : r?.status === 402 ? ICT_PRO[locale].setTitle : r?.status === 403 ? ICT_PRO[locale].enrol.tool : r?.status === 503 ? ICT_PRO[locale].later : t.net);
    return j;
  };
  /** Stuck: the rule of the next empty place, before any answer. */
  const askHint = async () => !busy && setHint(await send<Hint>({ hint: true }));
  const check = async () => {
    if (busy) return;
    if (!filled) return setErr(t.empty);
    const j = await send<Result>({});
    if (!j) return;
    setRes(j);
    setHint(null);
    try {
      localStorage.removeItem(draft);
    } catch {}
    if (j.saved) take(j.me);
    show();
  };
  const again = () => {
    setRes(null);
    setGiven(blankSet(set, item));
    show();
  };
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95";

  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
      {res && (
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5" role="status">
          <div className="flex items-center gap-4">
            <p className={cn("grid size-20 shrink-0 place-items-center rounded-full text-xl font-bold tabular-nums", res.right / res.total >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>
              {n(res.score)}/{n(res.marks)}
            </p>
            <div className="min-w-0">
              <p className="text-lg font-bold">{res.right === res.total ? t.full : `${t.got} ${n(res.score)}`}</p>
              {res.saved ? (
                <p className="text-sm text-muted-foreground">{t.saved}</p>
              ) : status === "ready" && !user ? (
                <Link href={`/${locale}/login?next=${encodeURIComponent(`${base}/tests/${set.slug}`)}`} className="text-sm font-semibold underline underline-offset-4">{t.login}</Link>
              ) : null}
            </div>
          </div>
          {res.gaps.some((g) => g.unsure) && <p className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.unsureN.replace("{n}", n(res.gaps.filter((g) => g.unsure).length))}</p>}
          {item.marks && <p className="mt-3 text-sm text-muted-foreground">{t.marksMade.replace("{n}", n(res.total)).replace("{a}", n(res.right)).replace("{m}", n(res.marks))}</p>}
          {res.lost > 0 && <p className="mt-3 rounded-2xl bg-warning-soft px-3 py-2 text-sm">{t.lost.replace("{n}", n(res.lost))}</p>}
          <WeakRules gaps={res.right < res.total ? res.gaps : []} rules={rules} lessons={lessons} locale={locale} />
        </section>
      )}

      <form
        className="rounded-3xl bg-card p-4 shadow-soft sm:p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!res) void check();
        }}
      >
        <SetFields set={set} item={item} box={box} given={given} onGiven={write} res={res} locale={locale} />
        <div aria-live="polite">
          {hint && !res && (
            <p className="mt-4 rounded-2xl bg-warning-soft px-3.5 py-2.5 text-[15px] leading-relaxed">
              {"done" in hint ? H.done : (
                <>
                  <b>{hint.at === null ? `${H.one}: ` : `(${String.fromCharCode(97 + hint.at)}) `}{hint.name}।</b> {hint.why}
                  {hint.signal && <span className="mt-1 block">{H.look}: <b lang="en">{hint.signal}</b></span>}
                </>
              )}
            </p>
          )}
        </div>
        {err && <p className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm" role="alert">{err}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {res ? (
            <>
              <button type="button" onClick={again} className={cn(btn, "bg-muted")}><RotateCcw className="size-4" /> {t.again}</button>
              {next && <Link href={`${base}/tests/${next}`} className={cn(btn, "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></Link>}
            </>
          ) : (
            <>
              <button type="submit" disabled={busy} className={cn(btn, "bg-go text-white disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.check}</button>
              <button type="button" onClick={() => void askHint()} disabled={busy} className={cn(btn, "bg-muted disabled:opacity-60")}><Lightbulb className="size-4" /> {H.ask}</button>
              {!item.marks && <span className="text-sm tabular-nums text-muted-foreground">{t.filled.replace("{n}", n(filled)).replace("{t}", n(set.cues.length))}</span>}
            </>
          )}
        </div>
      </form>

      {res && <SetExplained set={set} item={item} box={box} res={res} rules={rules} lessons={lessons} locale={locale} />}
    </div>
  );
}
