"use client";

import { Loader2, Search } from "@/components/icons";
import { useEffect, useState } from "react";

import { Overlay } from "@/components/ui/sheet";
import type { Locale } from "@/lib/i18n/config";
import { quoteMarkdown } from "@/lib/quotes/embed";

import type { QuoteView } from "./quote-item";

const T = {
  bn: { title: "বাণী যোগ করুন", search: "বাণী বা লেখক খুঁজুন…", none: "এই খোঁজে কোনো বাণী পাওয়া যায়নি।", failed: "লোড করা যায়নি।", close: "বন্ধ করুন" },
  en: { title: "Add a quote", search: "Search quotes or authors…", none: "No quotes match this search.", failed: "Couldn't load.", close: "Close" },
};

/** Finds a quote of ours for a post or a blog entry; gives it back as Markdown (lib/quotes/embed.ts). */
export function QuotePicker({ lang, onPick, onClose }: { lang: Locale; onPick: (markdown: string) => void; onClose: () => void }) {
  const t = T[lang];
  const [q, setQ] = useState("");
  const [found, setFound] = useState<{ for: string; items: QuoteView[] | null } | null>(null);
  useEffect(() => {
    let on = true;
    const id = window.setTimeout(() => {
      const p = new URLSearchParams({ locale: lang, ...(q.trim() && { q: q.trim() }) });
      fetch(`/api/quotes?${p}`)
        .then(async (r) => (r.ok ? ((await r.json()) as { items: QuoteView[] }).items : null))
        .catch(() => null)
        .then((items) => on && setFound({ for: q, items }));
    }, q ? 300 : 0);
    return () => {
      on = false;
      window.clearTimeout(id);
    };
  }, [q, lang]);
  return (
    <Overlay open onClose={onClose} side="bottom" z={110} title={t.title} closeLabel={t.close} className="h-[80dvh] lg:h-[70dvh]" bodyClassName="flex flex-col">
      <label className="relative m-3 block shrink-0">
        <span className="sr-only">{t.search}</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input type="search" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder={t.search} className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-4 text-[15px] outline-none focus:border-foreground/40" />
      </label>
      <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto px-3 pb-3" data-quote-picker>
        {!found && (
          <li className="grid h-24 place-items-center">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </li>
        )}
        {found && !found.items?.length && <li className="p-6 text-center text-muted-foreground">{found.items ? t.none : t.failed}</li>}
        {found?.items?.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => {
                onPick(quoteMarkdown(lang, x));
                onClose();
              }}
              className="block w-full rounded-xl px-3 py-3 text-left transition hover:bg-foreground/[0.05]"
            >
              <span lang={x.locale} className="line-clamp-3 leading-relaxed">{x.text}</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{x.author}</span>
            </button>
          </li>
        ))}
      </ul>
    </Overlay>
  );
}
