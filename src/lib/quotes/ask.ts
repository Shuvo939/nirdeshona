import "server-only";

import type { Locale } from "@/lib/i18n/config";
import { memo } from "@/lib/memo";
import { stemOf } from "@/lib/search/variants";

import { authorKey } from "./authors";
import { browseQuotes, quoteTagNames, type QuoteItem } from "./queries";

/** Quotes for Disha: from the collection, or none. By topic when the words name one, else by author or words. */
export async function sayingsAbout(wanted: string, locale: Locale, limit = 4): Promise<QuoteItem[]> {
  const seed = Math.random().toString(36).slice(2, 10);
  if (!wanted) return browseQuotes({ locale, sort: "random", seed, lang: locale, limit });
  const tags = await memo("quotes:tagkeys", 10 * 60_000, async () => [...(await quoteTagNames("bn")), ...(await quoteTagNames("en"))].map((t) => ({ slug: t.slug, key: authorKey(t.name) })));
  const keys = [authorKey(wanted), authorKey(stemOf(wanted))];
  const tag = tags.find((t) => keys.includes(t.key) || keys.includes(authorKey(t.slug)));
  if (tag) {
    const found = await browseQuotes({ locale, sort: "random", seed, tag: tag.slug, limit });
    if (found.length) return found;
  }
  return browseQuotes({ locale, sort: "popular", q: wanted, limit, slips: "names" });
}
