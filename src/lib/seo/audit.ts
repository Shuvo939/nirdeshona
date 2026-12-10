/*
 * SEO checks for a published post (pure; tested). Lengths follow what search results show:
 * about 60 characters of title and 70–160 of description; past that Google cuts with "…".
 */

export const SEO_LIMITS = { title: 60, descMin: 70, descMax: 160, thinWords: 150 } as const;

export const SEO_ISSUES = ["no_description", "short_description", "long_description", "long_title", "no_cover", "thin", "duplicate_title"] as const;
export type SeoIssue = (typeof SEO_ISSUES)[number];

export const SEO_ISSUE_LABEL: Record<SeoIssue, string> = {
  no_description: "No description",
  short_description: "Description too short",
  long_description: "Description too long",
  long_title: "Title too long",
  no_cover: "No cover image",
  thin: "Very short post",
  duplicate_title: "Same title as another post",
};

export type SeoInput = { title: string; seoTitle: string | null; seoDescription: string | null; excerpt: string | null; coverKey: string | null; words: number };

/** Characters as people see them (a Bangla conjunct counts once per code point, emoji once). */
export const charLen = (s: string) => [...s.trim()].length;

/** The title and description search engines get (same fallbacks as the article page's metadata). */
export function effective(a: Pick<SeoInput, "title" | "seoTitle" | "seoDescription" | "excerpt">) {
  const title = (a.seoTitle?.trim() || a.title).trim();
  const description = (a.seoDescription?.trim() || a.excerpt?.trim() || "").replace(/\s+/g, " ");
  return { title, description };
}

export function seoIssues(a: SeoInput, duplicate = false): SeoIssue[] {
  const { title, description } = effective(a);
  const out: SeoIssue[] = [];
  const d = charLen(description);
  if (!d) out.push("no_description");
  else if (d < SEO_LIMITS.descMin) out.push("short_description");
  else if (d > SEO_LIMITS.descMax) out.push("long_description");
  if (charLen(title) > SEO_LIMITS.title) out.push("long_title");
  if (!a.coverKey) out.push("no_cover");
  if (a.words < SEO_LIMITS.thinWords) out.push("thin");
  if (duplicate) out.push("duplicate_title");
  return out;
}

/** Keys (locale + normalised title) used by more than one post. */
export function duplicateTitles(rows: { locale: string; title: string; seoTitle: string | null }[]): Set<string> {
  const seen = new Map<string, number>();
  for (const r of rows) {
    const k = titleKey(r);
    seen.set(k, (seen.get(k) ?? 0) + 1);
  }
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}

export const titleKey = (r: { locale: string; title: string; seoTitle: string | null }) =>
  `${r.locale}:${effective({ ...r, seoDescription: null, excerpt: null }).title.toLowerCase().replace(/\s+/g, " ")}`;

/** Cut like a results page does, for the preview. */
export function cut(s: string, max: number): string {
  const chars = [...s];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : s;
}
