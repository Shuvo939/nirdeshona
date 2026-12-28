"use client";

import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account/account-provider";
import { Loader2, LogIn, Quote } from "@/components/icons";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { QuoteCard } from "./quote-card";
import type { QuoteLabels, QuoteView } from "./quote-item";

const box = "flex flex-col items-center gap-4 rounded-2xl bg-card p-8 text-center shadow-soft";
const button = "inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background";

/** Everything the reader saved, loaded after the (shared) page. */
export function SavedQuotes({ locale, labels: L }: { locale: Locale; labels: QuoteLabels }) {
  const { user, status } = useAccount();
  const [items, setItems] = useState<QuoteView[] | null>(null);
  const [more, setMore] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const uid = user?.id;
  const load = useCallback(async (offset: number) => {
    setState("busy");
    const r = await fetch(`/api/quotes/saved?locale=${locale}&offset=${offset}`, { cache: "no-store" }).catch(() => null);
    const d = r?.ok ? ((await r.json().catch(() => null)) as { items: QuoteView[]; more: boolean } | null) : null;
    if (!d) return setState("failed");
    setItems((cur) => (offset ? [...(cur ?? []), ...d.items.filter((x) => !cur?.some((c) => c.id === x.id))] : d.items));
    setMore(d.more);
    setState("idle");
  }, [locale]);
  useEffect(() => {
    if (uid) queueMicrotask(() => void load(0));
  }, [uid, load]);

  if (status === "ready" && !user)
    return (
      <div className={box}>
        <p className="text-muted-foreground">{L.savedGuest}</p>
        <Link href={`${href(locale, "/login")}?next=${encodeURIComponent(href(locale, "/quotes/collections"))}`} className={button}>
          <LogIn className="size-4" /> {L.login}
        </Link>
      </div>
    );
  if (!items && state !== "failed") return <div aria-busy className="h-48 animate-pulse rounded-2xl bg-card shadow-soft" />;
  if (items?.length === 0)
    return (
      <div className={box}>
        <p className="text-muted-foreground">{L.savedEmpty}</p>
        <Link href={href(locale, "/quotes/all")} className={button}>
          <Quote className="size-4" /> {L.browse}
        </Link>
      </div>
    );
  return (
    <div className="flex flex-col gap-2 sm:gap-4" data-saved-quotes>
      {items?.map((q) => <QuoteCard key={q.id} q={q} locale={locale} labels={L} />)}
      {(more || state === "failed") && (
        <button type="button" disabled={state === "busy"} onClick={() => void load(items?.length ?? 0)} className="mx-auto inline-flex h-11 items-center gap-2 rounded-full bg-card px-6 text-sm font-semibold shadow-soft hover:bg-muted">
          {state === "busy" && <Loader2 className="size-4 animate-spin" />} {state === "failed" ? `${L.error} ${L.retry}` : L.loadMore}
        </button>
      )}
    </div>
  );
}
