/*
 * Quotes the site never learns from. What somebody reads about faith or politics says nothing the site may
 * keep: such a quote counts in no interest, in no list and in no browser history, whoever reads it.
 */
export const QUIET_SLUGS = ["religion", "religious", "faith", "islam", "islamic", "quran", "hadith", "hinduism", "gita", "christianity", "bible", "buddhism", "prayer", "god", "politics", "political", "election"];

export const isQuiet = (q: { categorySlug: string | null; tags?: string[] }, author?: { quiet: boolean } | null) => !!author?.quiet || (!!q.categorySlug && QUIET_SLUGS.includes(q.categorySlug)) || (q.tags ?? []).some((t) => QUIET_SLUGS.includes(t));
