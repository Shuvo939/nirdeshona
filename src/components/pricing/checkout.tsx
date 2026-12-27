"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";

import { askToBuy } from "@/app/actions/purchases";
import { BookOpenText, CheckCircle2, Coins, Loader2, Minus, Plus } from "@/components/icons";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { shopText, termText } from "@/lib/i18n/shop";
import { MAX_QTY, safeBack } from "@/lib/purchases/rules";
import { cn } from "@/lib/utils";

const OPEN = "nd-checkout";
type Start = { planId?: string; packId?: string; courseId?: string; packageId?: string };
type Term = { days: number | null; until: string | null };
export type ShopPlan = { id: string; name: string; term: string; price: number };
export type ShopPack = { id: string; credits: number; price: number };
export type ShopCourse = Term & { id: string; slug: string; name: string; price: number };
export type ShopPackage = Term & { id: string; slug: string; name: string; price: number; courseIds: string[]; pro: boolean };

/** Opens the purchase sheet with this plan, pack, course or package in it. */
export function BuyButton({ start, className, children }: { start: Start; className?: string; children: ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent<Start>(OPEN, { detail: start }))}>
      {children}
    </button>
  );
}

/** One request for everything wanted; an owner approves it once the money has come. `?course=` and `?package=` open it by themselves. */
export function Checkout({ lang, plans, packs, courses, packages, how }: { lang: Locale; plans: ShopPlan[]; packs: ShopPack[]; courses: ShopCourse[]; packages: ShopPackage[]; how: string }) {
  const T = shopText(lang);
  const router = useRouter();
  const n = (v: number) => formatNumber(v, lang);
  const group = useId();
  const [open, setOpen] = useState(false);
  const asked = useRef(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [bundle, setBundle] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ back: string | null } | null>(null);
  const [busy, start] = useTransition();

  useEffect(() => {
    const show = (d: Start) => {
      asked.current = true;
      setSent(null);
      setError(null);
      setPlan(d.planId ?? null);
      setQty(d.packId ? { [d.packId]: 1 } : {});
      setBundle(d.packageId ?? null);
      setPicked(d.courseId ? [d.courseId] : []);
      setOpen(true);
    };
    const on = (e: Event) => show((e as CustomEvent<Start>).detail);
    // From a course page's button: this course is already in the list.
    const q = new URLSearchParams(window.location.search);
    const course = courses.find((c) => c.slug === q.get("course"));
    const pack = packages.find((p) => p.slug === q.get("package"));
    // Once: sending the request refreshes the page, and that must not open a new one.
    if ((course || pack) && !asked.current) queueMicrotask(() => show({ courseId: course?.id, packageId: pack?.id }));
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, [courses, packages]);

  const box = packages.find((p) => p.id === bundle);
  // A package with Pro in it needs no plan, and its courses are not paid for again.
  const chosen = box?.pro ? undefined : plans.find((p) => p.id === plan);
  const single = courses.filter((c) => picked.includes(c.id) && !box?.courseIds.includes(c.id));
  const total = (box?.price ?? 0) + single.reduce((s, c) => s + c.price, 0) + (chosen?.price ?? 0) + packs.reduce((s, p) => s + p.price * (qty[p.id] ?? 0), 0);
  const step = (id: string, by: number) => setQty((q) => ({ ...q, [id]: Math.min(MAX_QTY, Math.max(0, (q[id] ?? 0) + by)) }));
  const send = () =>
    start(async () => {
      setError(null);
      const back = safeBack(new URLSearchParams(window.location.search).get("back"));
      const r = await askToBuy({ planId: chosen?.id ?? null, courses: single.map((c) => c.id), packageId: box?.id ?? null, packs: Object.entries(qty).map(([id, q]) => ({ id, qty: q })), note, back }).catch(() => ({ error: "other" }));
      if (r && "ok" in r && r.ok) return setSent({ back });
      const code = r?.error ?? "other";
      if (code === "login") return router.push(`/${lang}/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`);
      setError(code === "too_many" || code === "slow_down" || code === "owned" ? T.errors[code] : T.errors.other);
    });
  const row = "flex items-center gap-3 rounded-2xl border border-border px-4 py-3";
  const round = "grid size-9 shrink-0 place-items-center rounded-full bg-muted transition hover:bg-border disabled:opacity-40";

  return (
    <Overlay
      open={open}
      onClose={() => setOpen(false)}
      side="bottom"
      title={sent ? T.sentTitle : T.title}
      footer={
        sent ? undefined : (
          <div className="flex items-center justify-between gap-4 px-1">
            <p>
              <span className="block text-xs text-muted-foreground">{T.total}</span>
              <span className="text-2xl font-bold tabular-nums" data-total={total}>৳{n(total)}</span>
            </p>
            <button type="button" onClick={send} disabled={busy || !total} className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50">
              {busy && <Loader2 className="size-4 animate-spin" />} {busy ? T.sending : T.send}
            </button>
          </div>
        )
      }
    >
      {sent ? (
        <div className="flex flex-col items-center gap-4 px-6 py-8 text-center">
          <CheckCircle2 className="size-12 text-success" />
          <p className="max-w-sm">{T.sentText}</p>
          <div className="flex flex-wrap justify-center gap-2">
            {sent.back && (
              <Link href={sent.back} className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
                {T.goBack}
              </Link>
            )}
            <Link href={`/${lang}/account?tab=usage`} className="inline-flex h-11 items-center rounded-full bg-muted px-5 text-sm font-semibold">
              {T.seeAll}
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-4 sm:p-5">
          {packages.length > 0 && (bundle || picked.length === 0) && (
            <fieldset>
              <legend className="mb-2 font-semibold">{T.package}</legend>
              <div className="flex flex-col gap-2">
                {[...packages, null].map((p) => (
                  <label key={p?.id ?? "none"} className={cn(row, "cursor-pointer", bundle === (p?.id ?? null) && "border-foreground")}>
                    <input type="radio" name={`${group}-p`} checked={bundle === (p?.id ?? null)} onChange={() => setBundle(p?.id ?? null)} className="size-4 accent-foreground" />
                    <span className="min-w-0 flex-1 font-medium">{p ? p.name : T.noPackage}</span>
                    {p && <b className="shrink-0 text-sm tabular-nums">৳{n(p.price)}</b>}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {courses.length > 0 && (
            <fieldset>
              <legend className="mb-2 font-semibold">{T.course}</legend>
              <div className="flex flex-col gap-2">
                {courses.map((c) => {
                  const inside = !!box?.courseIds.includes(c.id);
                  const on = inside || picked.includes(c.id);
                  return (
                    <label key={c.id} className={cn(row, "cursor-pointer", on && "border-foreground")} data-shop-course={c.slug}>
                      <input type="checkbox" checked={on} disabled={inside} onChange={() => setPicked((x) => (x.includes(c.id) ? x.filter((i) => i !== c.id) : [...x, c.id]))} className="size-4 accent-foreground" />
                      <BookOpenText className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{c.name}</span>
                        <span className="text-sm text-muted-foreground">{termText(c, lang)}</span>
                      </span>
                      <span className="shrink-0 text-sm tabular-nums">{inside ? <span className="text-muted-foreground">{T.inPackage}</span> : <b>৳{n(c.price)}</b>}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {box?.pro ? (
            <p className="rounded-2xl bg-success-soft p-4 text-sm font-medium text-success">{T.hasPro} {T.carry}</p>
          ) : (
          <fieldset>
            <legend className="mb-2 font-semibold">{T.plan}</legend>
            <div className="flex flex-col gap-2">
              {[...plans, null].map((p) => (
                <label key={p?.id ?? "none"} className={cn(row, "cursor-pointer", plan === (p?.id ?? null) && "border-foreground")}>
                  <input type="radio" name={group} checked={plan === (p?.id ?? null)} onChange={() => setPlan(p?.id ?? null)} className="size-4 accent-foreground" />
                  <span className="min-w-0 flex-1 font-medium">{p ? p.name : T.noPlan}</span>
                  {p && (
                    <span className="shrink-0 text-sm tabular-nums">
                      <b>৳{n(p.price)}</b> <span className="text-muted-foreground">{p.term}</span>
                    </span>
                  )}
                </label>
              ))}
            </div>
            {chosen && <p className="mt-2 text-xs text-muted-foreground">{T.carry}</p>}
          </fieldset>
          )}

          {packs.length > 0 && (
            <section>
              <h3 className="mb-2 font-sans text-base font-semibold">{total ? T.add : T.packs}</h3>
              <ul className="flex flex-col gap-2">
                {packs.map((p) => (
                  <li key={p.id} className={cn(row, (qty[p.id] ?? 0) > 0 && "border-foreground")} data-pack={p.credits}>
                    <Coins className="size-4 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{T.packCredits.replace("{n}", n(p.credits))}</span>
                      <span className="text-sm tabular-nums text-muted-foreground">৳{n(p.price)}</span>
                    </span>
                    <button type="button" onClick={() => step(p.id, -1)} disabled={!qty[p.id]} aria-label={`${T.packCredits.replace("{n}", n(p.credits))}: ${T.less}`} className={round}>
                      <Minus className="size-4" />
                    </button>
                    <span className="w-5 text-center font-semibold tabular-nums" aria-live="polite">{n(qty[p.id] ?? 0)}</span>
                    <button type="button" onClick={() => step(p.id, 1)} disabled={(qty[p.id] ?? 0) >= MAX_QTY} aria-label={`${T.packCredits.replace("{n}", n(p.credits))}: ${T.more}`} className={round}>
                      <Plus className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="rounded-2xl bg-muted p-4 text-sm">
            <h3 className="font-sans text-sm font-semibold">{T.howTitle}</h3>
            {how ? (
              <p className="mt-1 whitespace-pre-wrap">{how}</p>
            ) : (
              <p className="mt-1">
                {T.howEmpty}{" "}
                <Link href={`/${lang}/contact?topic=premium`} className="font-semibold underline underline-offset-2">
                  {T.contact}
                </Link>
              </p>
            )}
          </section>

          <label className="block text-sm">
            <span className="mb-1.5 block font-semibold">{T.note}</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={T.notePh} className="h-11 w-full rounded-xl border border-border bg-background px-3" />
          </label>
          {!total && <p className="text-sm text-muted-foreground">{T.empty}</p>}
          {error && <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        </div>
      )}
    </Overlay>
  );
}
