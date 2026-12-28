"use client";

import { useMemo, useState } from "react";

import { Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";

import { quotesHref, type QuoteLabels } from "./quote-item";

/** The first letter, without a Bengali vowel sign or mark. */
const letter = (name: string) => name.trim().normalize("NFC").charAt(0).toUpperCase();

/** Authors by letter, with a search that filters as you type. */
export function AuthorList({ locale, authors, labels: L }: { locale: Locale; authors: { author: string; n: number }[]; labels: QuoteLabels }) {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const want = q.trim().normalize("NFC").toLowerCase();
    const out = new Map<string, typeof authors>();
    for (const a of [...authors].sort((x, y) => x.author.localeCompare(y.author, locale))) {
      if (want && !a.author.normalize("NFC").toLowerCase().includes(want)) continue;
      const k = letter(a.author);
      out.set(k, [...(out.get(k) ?? []), a]);
    }
    return [...out];
  }, [authors, q, locale]);
  return (
    <div className="flex flex-col gap-3" data-author-list>
      <label className="flex h-12 items-center gap-2 rounded-full bg-card px-4 shadow-soft focus-within:ring-2 focus-within:ring-foreground/15 max-sm:mx-3">
        <Search className="size-[18px] shrink-0 text-muted-foreground" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.findAuthor} aria-label={L.findAuthor} maxLength={80} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
      </label>
      {groups.length === 0 && <p className="rounded-2xl bg-card p-6 text-center text-sm text-muted-foreground">{L.noAuthor}</p>}
      {groups.map(([k, list]) => (
        <section key={k} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-1 px-2 text-sm font-semibold text-muted-foreground">{k}</h2>
          <ul className="grid sm:grid-cols-2">
            {list.map((a) => (
              <li key={a.author}>
                <Link href={quotesHref(locale, { author: a.author })} className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-foreground/[0.05]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-sm font-semibold">{k}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{a.author}</span>
                    <span className="block text-xs text-muted-foreground">{L.count.replace("{n}", formatNumber(a.n, locale))}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
