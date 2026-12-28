import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

import type { SocialSpace, TabLabels } from "./nav";

/** The name beside the logo and the words of the tabs of each place. */
export function spaceText(locale: Locale, space: SocialSpace): { name: string; tabs: TabLabels } {
  const t = getDict(locale);
  if (space === "quotes") {
    const Q = t.quotes;
    return { name: Q.space.name, tabs: { quotesHome: Q.space.forYou, quotesAll: Q.allQuotes, quoteAuthors: Q.space.authors, quoteSets: Q.space.sets } };
  }
  const S = t.social;
  return { name: S.name, tabs: { feed: S.feed, groups: S.groups, blog: S.blog } };
}
