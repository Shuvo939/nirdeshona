"use client";

import { useEffect, useState } from "react";

import { toast } from "@/components/community/toast";
import { ChevronRight, X } from "@/components/icons";
import { useConfirm } from "@/components/ui/confirm";
import Link from "@/components/ui/link";
import { feedPrefs } from "@/lib/blog/history";
import { keepStyle } from "@/lib/browser/disha-local";
import type { Known } from "@/lib/help/known";
import { ADDRESSES, LENGTHS, type ChatStyle } from "@/lib/help/style";
import { formatDate } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { cn } from "@/lib/utils";

const API = "/api/help/me";
const sent = (method: string, url: string, body?: unknown) => fetch(url, { method, ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) }).then((r) => r.ok, () => false);

/** In Disha's settings: how she answers, and everything she knows about the reader, each thing to be deleted or the whole turned off. */
export function DishaKnown({ locale, userId }: { locale: "bn" | "en"; userId: string }) {
  const T = dishaText(locale).known;
  /** undefined: on its way; null: couldn't be had. */
  const [k, setK] = useState<Known | null | undefined>(undefined);
  const [confirm, dialog] = useConfirm(locale);
  useEffect(() => {
    const stop = new AbortController();
    void fetch(`${API}?locale=${locale}`, { cache: "no-store", signal: stop.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Known>) : null))
      .catch(() => null)
      .then((v) => !stop.signal.aborted && setK(v));
    return () => stop.abort();
  }, [locale]);

  if (k === undefined) return <div className="mb-5 h-48 animate-pulse rounded-2xl bg-muted" aria-hidden />;
  if (k === null) return <p role="status" className="mb-5 rounded-2xl bg-warning-soft px-3.5 py-2.5 text-sm">{dishaText(locale).menu.failed}</p>;

  /** Shown at once; back as it was when it couldn't be kept. */
  const change = async (next: Known, work: Promise<boolean>) => {
    setK(next);
    const ok = await work;
    if (!ok) setK(k);
    toast(ok ? T.saved : T.failed);
    return ok;
  };
  const style = async (part: Partial<ChatStyle>) => {
    const next = { ...k.style, ...part };
    if (await change({ ...k, style: next }, sent("PUT", API, next))) keepStyle(userId, next);
  };
  const learn = async (on: boolean) => {
    if (await change({ ...k, learn: on }, sent("PUT", "/api/feed/profile", { learn: on }))) feedPrefs.set({ ...feedPrefs.get(), learn: on });
  };
  const drop = (key: string) => void change({ ...k, interests: k.interests.filter((x) => x.key !== key), stuck: k.stuck.filter((x) => x.key !== key) }, sent("DELETE", `${API}?key=${encodeURIComponent(key)}`));
  const dropAll = async () => {
    if (await confirm({ title: T.all, text: T.allText, mode: "forever", confirmLabel: T.all })) void change({ ...k, interests: [], stuck: [] }, sent("DELETE", `${API}?all=1`));
  };

  const pick = <V extends string>(label: string, options: readonly V[], now: V, names: Record<V, string>, set: (v: V) => void) => (
    <fieldset className="mt-4">
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((v) => (
          <button key={v} type="button" aria-pressed={v === now} onClick={() => v !== now && set(v)} className={cn("min-h-11 rounded-full border px-4 text-sm font-medium transition", v === now ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}>
            {names[v]}
          </button>
        ))}
      </div>
    </fieldset>
  );
  const chips = (label: string, rows: { key: string; name: string }[]) =>
    rows.length > 0 && (
      <div className="mt-4">
        <h3 className="text-sm font-semibold">{label}</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {rows.map((r) => (
            <li key={r.key} className="inline-flex max-w-full items-center rounded-full bg-muted pl-3.5 text-sm">
              <span className="min-w-0 truncate">{r.name}</span>
              <button type="button" onClick={() => drop(r.key)} aria-label={T.drop.replace("{x}", r.name)} className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:text-danger">
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  const own = [
    { label: T.level, value: k.level ?? T.notSet, href: `/${locale}/account?tab=customize` },
    { label: T.exam, value: k.examDate ? formatDate(k.examDate, locale) : T.notSet, href: `/${locale}/dashboard/planner` },
    ...(k.weak.length ? [{ label: T.weak, value: k.weak.join(", "), href: `/${locale}/dashboard/results` }] : []),
  ];
  const nothing = !k.interests.length && !k.stuck.length;
  return (
    <>
      <section data-disha-style>
        <h2 className="text-lg font-semibold">{T.how}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{T.howNote}</p>
        {pick(T.length, LENGTHS, k.style.length, T.lengths, (length) => void style({ length }))}
        {pick(T.address, ADDRESSES, k.style.address, T.addresses, (address) => void style({ address }))}
        {pick(T.first, ["direct", "hint"] as const, k.style.first, T.firsts, (first) => void style({ first }))}
      </section>
      <section className="mb-6 mt-6 border-b border-t border-border py-5" data-disha-known>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">{T.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{k.learn ? T.note : T.off}</p>
          </div>
          <button type="button" role="switch" aria-checked={k.learn} aria-label={T.learn} onClick={() => void learn(!k.learn)} className={cn("relative mt-1 h-8 w-14 shrink-0 rounded-full transition", k.learn ? "bg-success" : "bg-border")}>
            <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", k.learn && "translate-x-6")} />
          </button>
        </div>
        <ul className="mt-3 divide-y divide-border">
          {own.map((r) => (
            <li key={r.label}>
              <Link href={r.href} className="flex min-h-12 items-center gap-3 py-2 text-[15px]">
                <span className="shrink-0 font-medium">{r.label}</span>
                <span className="min-w-0 flex-1 text-right text-sm text-muted-foreground">{r.value}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
        {chips(T.stuck, k.stuck)}
        {chips(T.interests, k.interests)}
        {nothing ? (
          <p className="mt-3 text-sm text-muted-foreground">{T.none}</p>
        ) : (
          <button type="button" onClick={() => void dropAll()} className="mt-4 min-h-11 rounded-full bg-muted px-4 text-sm font-semibold text-danger transition hover:bg-border/70">
            {T.all}
          </button>
        )}
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          {T.never} <Link href={`/${locale}/privacy`} className="underline">{T.privacy}</Link>
        </p>
      </section>
      {dialog}
    </>
  );
}
