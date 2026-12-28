"use client";

import { useSyncExternalStore } from "react";

import { CalendarDays } from "@/components/icons";
import Link from "@/components/ui/link";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { anniversaries } from "@/lib/quotes/authors";
import { href } from "@/lib/utils";

import { AuthorFace } from "./author-face";
import type { QuoteLabels } from "./quote-item";

type Row = { slug: string; nameBn: string; nameEn: string; photo: string | null; bornYear: number | null; bornDay: string | null; diedYear: number | null; diedDay: string | null };

const none = () => () => {};
const today = () => new Date(Date.now() + 6 * 3_600_000).toISOString().slice(5, 10);

/** Authors born or gone on this day. The page is cached, so the day is read in the browser. */
export function AuthorsToday({ locale, authors, labels: L }: { locale: Locale; authors: Row[]; labels: QuoteLabels }) {
  const day = useSyncExternalStore(none, today, () => "");
  const list = anniversaries(authors, day).slice(0, 4);
  if (!list.length) return null;
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-soft" data-authors-today>
      <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
        <CalendarDays className="size-[18px] text-muted-foreground" aria-hidden /> {L.today}
      </h2>
      <ul className="-mx-2 flex flex-col gap-0.5">
        {list.map(({ author: a, what }) => {
          const name = (locale === "en" ? a.nameEn || a.nameBn : a.nameBn || a.nameEn);
          const year = what === "born" ? a.bornYear : a.diedYear;
          return (
            <li key={a.slug + what}>
              <Link href={href(locale, `/quotes/authors/${a.slug}`)} className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition hover:bg-foreground/[0.05]">
                <AuthorFace name={name} photo={a.photo} className="size-9" />
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-medium">{name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {what === "born" ? L.bornToday : L.diedToday}
                    {year && year > 0 ? ` · ${formatNumber(String(year), locale)}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
