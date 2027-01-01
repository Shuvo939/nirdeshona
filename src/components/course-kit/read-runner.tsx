"use client";

import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { ArrowRight, Check, Loader2, RotateCcw } from "@/components/icons";
import Link from "@/components/ui/link";
import type { LearnerState } from "@/lib/course-kit/learner";
import type { ReadPaper, ReadResult } from "@/lib/course-kit/read-set";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { ICT_PRO } from "@/lib/i18n/ict-pro";
import { cn } from "@/lib/utils";

import { useKit } from "./kit-context";
import { useCourseMe } from "./me";
import { ReadExplained, ReadFields } from "./read-board";

const T = {
  bn: { check: "উত্তর মেলাও", filled: "{n}/{t} লেখা হয়েছে", empty: "আগে অন্তত একটি উত্তর দাও", net: "মেলানো গেল না। ইন্টারনেট দেখে আবার চেষ্টা করো, লেখা মুছে যায়নি।", slow: "একটু বেশি দ্রুত হচ্ছে। এক মিনিট পরে আবার চেষ্টা করো, লেখা মুছে যায়নি।", got: "পেয়েছ {a}, মোট {b}", full: "সব ঠিক, দারুণ!", saved: "ফল তোমার অগ্রগতিতে রাখা হয়েছে", login: "লগইন করলে ফল রাখা যায়", again: "আবার দাও", next: "পরের সেট", lessons: "এই প্রশ্নের পাঠগুলো দেখো" },
  en: { check: "Check the answers", filled: "{n}/{t} written", empty: "Give at least one answer first", net: "Could not check. Look at your connection and try again; your answers are still here.", slow: "That was a little fast. Try again in a minute; your answers are still here.", got: "You got {a} of {b}", full: "All right, well done!", saved: "Saved in your progress", login: "Log in to keep your results", again: "Try again", next: "Next set", lessons: "See the lessons of this question" },
};

/** A passage with its questions: answered here, marked on the server, then each answer beside a sample. */
export function ReadRunner({ slug, paper, base, lessons, next, locale }: { slug: string; paper: ReadPaper; base: string; lessons: string; next: string | null; locale: Locale }) {
  const t = T[locale];
  const kit = useKit();
  const { user, status } = useAccount();
  const { take } = useCourseMe();
  const draft = `${kit.store}.set.${slug}`;
  const total = paper.tasks.length;
  const [given, setGiven] = useState<string[]>([]);
  const [res, setRes] = useState<(ReadResult & { saved: boolean; me?: LearnerState | null }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const n = (x: number) => formatNumber(x, locale);
  const show = () => requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  const filled = given.filter((x) => x.trim()).length;

  // What was written stays when the page is left by accident.
  useEffect(() => {
    try {
      const had = JSON.parse(localStorage.getItem(draft) ?? "null") as unknown;
      if (Array.isArray(had) && had.length <= total) queueMicrotask(() => setGiven(had.map(String)));
    } catch {}
  }, [draft, total]);
  const change = (g: string[]) => {
    setGiven(g);
    setErr(null);
    try {
      localStorage.setItem(draft, JSON.stringify(g));
    } catch {}
  };
  const check = async () => {
    if (busy) return;
    if (!filled) return setErr(t.empty);
    setBusy(true);
    setErr(null);
    const r = await fetch(`${kit.api}/sets`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ set: slug, given: paper.tasks.map((_, i) => given[i] ?? "") }) }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as (ReadResult & { saved: boolean; me?: LearnerState | null }) | null) : null;
    setBusy(false);
    if (!j) return setErr(r?.status === 429 ? t.slow : r?.status === 402 ? ICT_PRO[locale].setTitle : r?.status === 403 ? ICT_PRO[locale].enrol.tool : r?.status === 503 ? ICT_PRO[locale].later : t.net);
    setRes(j);
    try {
      localStorage.removeItem(draft);
    } catch {}
    if (j.saved) take(j.me);
    show();
  };
  const btn = "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-semibold transition active:scale-95";
  if (!res)
    return (
      <div ref={top} className="scroll-mt-20 rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <ReadFields paper={paper} given={given} onGiven={change} locale={locale} />
        {err && <p className="mt-3 rounded-2xl bg-danger-soft px-3 py-2 text-sm" role="alert">{err}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={() => void check()} className={cn(btn, "bg-go text-white disabled:opacity-60")}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {t.check}</button>
          <span className="text-sm tabular-nums text-muted-foreground">{t.filled.replace("{n}", n(filled)).replace("{t}", n(total))}</span>
        </div>
      </div>
    );
  return (
    <div ref={top} className="flex scroll-mt-20 flex-col gap-5">
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5" role="status">
        <div className="flex items-center gap-4">
          <p className={cn("grid size-20 shrink-0 place-items-center rounded-full text-lg font-bold tabular-nums", res.self / res.marks >= 0.6 ? "bg-success-soft text-success" : "bg-warning-soft")}>{n(res.self)}/{n(res.marks)}</p>
          <div className="min-w-0">
            <p className="text-lg font-bold">{res.self === res.marks ? t.full : t.got.replace("{a}", n(res.self)).replace("{b}", n(res.marks))}</p>
            {res.saved ? (
              <p className="text-sm text-muted-foreground">{t.saved}</p>
            ) : status === "ready" && !user ? (
              <Link href={`/${locale}/login?next=${encodeURIComponent(`${base}/tests/${slug}`)}`} className="text-sm font-semibold underline underline-offset-4">{t.login}</Link>
            ) : null}
            {res.self < res.marks && <p><Link href={lessons} className="text-sm font-semibold underline underline-offset-4">{t.lessons}</Link></p>}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => (setRes(null), setGiven([]), show())} className={cn(btn, "bg-muted")}><RotateCcw className="size-4" /> {t.again}</button>
          {next && <Link href={`${base}/tests/${next}`} className={cn(btn, "bg-go text-white")}>{t.next} <ArrowRight className="size-4" /></Link>}
        </div>
      </section>
      <ReadExplained paper={paper} res={res} locale={locale} />
      <details className="rounded-3xl bg-card px-4 py-3 shadow-soft"><summary className="min-h-7 cursor-pointer font-semibold">Passage</summary><div className="mt-3">{paper.passage.map((p) => <p key={p} lang="en" className="mb-2 text-[17px] leading-relaxed">{p}</p>)}</div></details>
    </div>
  );
}
