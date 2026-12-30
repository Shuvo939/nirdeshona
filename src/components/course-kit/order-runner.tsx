"use client";

import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { ArrowRight, Check, CircleCheck, CircleX, Loader2, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import type { LearnerState } from "@/lib/course-kit/learner";
import { letterAt, type OrderResult } from "@/lib/course-kit/order-set";
import type { OpenSet } from "@/lib/course-kit/sets";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { OrderBoard } from "./order-board";

const T = {
  bn: {
    how: "বাক্যগুলো এলোমেলো আছে। ঠিক ক্রমে সাজাও। প্রতিটি ঠিক জায়গায় ১ নম্বর।",
    filled: "{n}/{t} সাজানো হয়েছে",
    check: "উত্তর মেলাও",
    empty: "আগে অন্তত একটি বাক্য সাজাও",
    net: "মেলানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো, সাজানো মুছে যায়নি।",
    slow: "একটু বেশি দ্রুত হচ্ছে। এক মিনিট পরে আবার চেষ্টা করো, সাজানো মুছে যায়নি।",
    got: "পেয়েছ",
    full: "সব ঠিক, দারুণ!",
    pairs: "পরপর ঠিক বসেছে {n}টি জোড়া, মোট {t}টির মধ্যে। একটি বাক্য ভুল জায়গায় গেলে তার পরেরগুলোও সরে যায়, তাই জোড়া দেখলে বোঝা যায় আসলে কতটা বুঝেছ।",
    saved: "ফল তোমার অগ্রগতিতে রাখা হয়েছে",
    login: "লগইন করলে ফল রাখা যায়",
    weak: "যে সংকেতগুলো আবার দেখবে",
    times: "{n}টি ভুল",
    answer: "ঠিক ক্রম, আর কেন",
    wrote: "তুমি দিয়েছ {x}",
    none: "ফাঁকা ছিল",
    signal: "সংকেত",
    again: "আবার দাও",
    next: "পরের সেট",
    note: "প্রতিটি ঠিক জায়গায় এক নম্বর ধরা হয়েছে। বোর্ডের লিখিত আংশিক নম্বরের নিয়ম আমরা পাইনি।",
  },
  en: {
    how: "The sentences are out of order. Put them right. Each right place is 1 mark.",
    filled: "{n}/{t} placed",
    check: "Check the order",
    empty: "Place at least one sentence first",
    net: "Could not check. Look at your connection and try again; your order is still here.",
    slow: "That was a little fast. Try again in a minute; your order is still here.",
    got: "You got",
    full: "All right, well done!",
    pairs: "{n} of {t} neighbours follow each other rightly. One sentence out of place moves all the others, so this shows how much you really understood.",
    saved: "Saved in your progress",
    login: "Log in to keep your results",
    weak: "Signals to look at again",
    times: "{n} wrong",
    answer: "The right order, and why",
    wrote: "You put {x}",
    none: "Left empty",
    signal: "Signal",
    again: "Try again",
    next: "Next set",
    note: "One mark is given for each right place. We found no written rule of the boards for part marks.",
  },
};

type Rules = Record<string, { name: string; why: string; lesson: string }>;

/** The right order, each sentence with the word that gives its place away. */
export function OrderExplained({ places, rules, locale }: { places: OrderResult["places"]; rules: Rules; locale: Locale }) {
  const t = T[locale];
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">{t.answer}</h2>
      <ol className="overflow-hidden rounded-3xl bg-card shadow-soft">
        {places.map((p, i) => {
          const at = p.line.t.indexOf(p.line.clue);
          return (
            <li key={i} className="flex gap-3 border-b border-border px-4 py-4 last:border-b-0">
              {p.right ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-danger" />}
              <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
                <p lang="en" className="text-[16px]"><b>{i + 1}-{p.letter}</b> {p.line.t.slice(0, at)}<mark className="rounded-md bg-warning-soft px-1 font-bold text-foreground">{p.line.clue}</mark>{p.line.t.slice(at + p.line.clue.length)}</p>
                {!p.right && <p className="text-danger">{p.given ? t.wrote.replace("{x}", p.given) : t.none}</p>}
                <p className="mt-1"><span className="mr-2 inline-block rounded-full bg-muted px-2.5 py-0.5 text-xs font-bold">{rules[p.line.rule].name}</span>{p.line.why}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 px-1 text-sm text-muted-foreground">{t.note}</p>
    </section>
  );
}

/** A rearranging set: ordered here, marked on the server; then every sentence shows the word that gives its place away. */
export function OrderRunner({ set, rules, base, lessons, next, locale }: { set: OpenSet & { slug: string }; rules: Rules; base: string; lessons: string; next: string | null; locale: Locale }) {
  const t = T[locale];
  const kit = useKit();
  const { user, status } = useAccount();
  const { take } = useCourseMe();
  const draft = `${kit.store}.set.${set.slug}`;
  const total = set.cues.length;
  const [order, setOrder] = useState<number[]>([]);
  const [res, setRes] = useState<(OrderResult & { saved: boolean; me?: LearnerState | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const n = (x: number) => formatNumber(x, locale);
  const show = () => requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));

  // What was put in order stays when the page is left by accident.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(draft) ?? "null") as unknown;
      if (Array.isArray(had) && had.length <= total && new Set(had).size === had.length && had.every((x) => Number.isInteger(x) && x >= 0 && x < total)) queueMicrotask(() => setOrder(had as number[]));
    } catch {}
  }, [draft, total]);
  const change = (o: number[]) => {
    setOrder(o);
    setErr(null);
    try {
      localStorage.setItem(draft, JSON.stringify(o));
    } catch {}
  };
  const check = async () => {
    if (busy) return;
    if (!order.length) return setErr(t.empty);
    setBusy(true);
    setErr(null);
    const r = await fetch(`${kit.api}/sets`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: set.slug, given: set.cues.map((_, i) => (i < order.length ? letterAt(order[i]) : "")) }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as (OrderResult & { saved: boolean; me?: LearnerState | null }) | null) : null;
    setBusy(false);
    if (!j) return setErr(r?.status === 429 ? t.slow : r?.status === 402 ? ICT_PRO[locale].setTitle : r?.status === 403 ? ICT_PRO[locale].enrol.tool : r?.status === 503 ? ICT_PRO[locale].later : t.net);
    setRes(j);
    try {
      localStorage.removeItem(draft);
    } catch {}
    if (j.saved) take(j.me);
    show();
  };
  const weak = res ? Object.entries(res.places.reduce<Record<string, number>>((m, p) => (p.right ? m : { ...m, [p.line.rule]: (m[p.line.rule] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]) : [];
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95";
  const foot = (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      {res ? (
        <>
          <button type="button" onClick={() => (setRes(null), setOrder([]), show())} className={cn(btn, "bg-muted")}><RotateCcw className="size-4" /> {t.again}</button>
          {next && <Link href={`${base}/tests/${next}`} className={cn(btn, "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></Link>}
        </>
      ) : (
        <>
          <button type="button" disabled={busy} onClick={() => void check()} className={cn(btn, "bg-go text-white disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.check}</button>
          <span className="text-sm tabular-nums text-muted-foreground">{t.filled.replace("{n}", n(order.length)).replace("{t}", n(total))}</span>
        </>
      )}
    </div>
  );

  if (!res)
    return (
      <div ref={top} className="scroll-mt-20 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <p className="mb-4 text-[15px]">{t.how}</p>
        <OrderBoard sentences={set.cues} order={order} onChange={change} locale={locale} />
        {err && <p className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm" role="alert">{err}</p>}
        {foot}
      </div>
    );
  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5" role="status">
        <div className="flex items-center gap-4">
          <p className={cn("grid size-20 shrink-0 place-items-center rounded-full text-xl font-bold tabular-nums", res.right / res.total >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>{n(res.score)}/{n(res.marks)}</p>
          <div className="min-w-0">
            <p className="text-lg font-bold">{res.right === res.total ? t.full : `${t.got} ${n(res.score)}`}</p>
            {res.saved ? (
              <p className="text-sm text-muted-foreground">{t.saved}</p>
            ) : status === "ready" && !user ? (
              <Link href={`/${locale}/login?next=${encodeURIComponent(`${base}/tests/${set.slug}`)}`} className="text-sm font-semibold underline underline-offset-4">{t.login}</Link>
            ) : null}
          </div>
        </div>
        {res.right < res.total && <p className="mt-3 text-[15px]">{t.pairs.replace("{n}", n(res.pairs)).replace("{t}", n(res.total - 1))}</p>}
        {weak.length > 0 && (
          <>
            <h2 className="mb-1 mt-4 font-bold">{t.weak}</h2>
            <ul>
              {weak.map(([r, k]) => (
                <li key={r} className="border-t border-border first:border-t-0">
                  <Link href={`${lessons}/${rules[r].lesson}`} className="flex min-h-12 items-center gap-3 rounded-xl px-1 py-2 hover:bg-muted/50">
                    <span className="min-w-0 flex-1 font-semibold">{rules[r].name}</span>
                    <span className="shrink-0 text-sm text-danger">{t.times.replace("{n}", n(k))}</span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {foot}
      </section>
      <OrderExplained places={res.places} rules={rules} locale={locale} />
    </div>
  );
}
