/* Docs search, client-safe: it never imports the pages themselves (the index is fetched). */

export type SearchEntry = {
  href: string;
  title: string;
  section: string;
  description: string;
  headings: { id: string; text: string }[];
  text: string;
};

/** Ranks index entries for a query: title > heading > description > body; every word must appear. */
export function searchDocs(
  index: SearchEntry[],
  query: string,
  limit = 12,
): {
  entry: SearchEntry;
  heading?: { id: string; text: string };
  score: number;
}[] {
  const words = query
    .normalize("NFC")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return [];
  const out: {
    entry: SearchEntry;
    heading?: { id: string; text: string };
    score: number;
  }[] = [];
  for (const e of index) {
    const title = e.title.toLowerCase();
    const desc = e.description.toLowerCase();
    const body = e.text.toLowerCase();
    let score = 0;
    let all = true;
    for (const w of words) {
      const inHeading = e.headings.some((h) =>
        h.text.toLowerCase().includes(w),
      );
      const s =
        (title.includes(w) ? 10 : 0) +
        (inHeading ? 6 : 0) +
        (desc.includes(w) ? 4 : 0) +
        (body.includes(w) ? 1 : 0);
      if (!s) all = false;
      score += s;
    }
    if (!all) continue;
    if (title.startsWith(words[0])) score += 5;
    const heading =
      e.headings.find((h) =>
        words.every((w) => h.text.toLowerCase().includes(w)),
      ) ?? e.headings.find((h) => h.text.toLowerCase().includes(words[0]));
    out.push({ entry: e, heading, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** A short piece of body text around the first word of the query, for result previews. */
export function snippet(text: string, query: string, size = 140): string {
  const w = query.toLowerCase().split(/\s+/).filter(Boolean)[0] ?? "";
  const i = w ? text.toLowerCase().indexOf(w) : -1;
  if (i < 0) return text.slice(0, size) + (text.length > size ? "…" : "");
  const start = Math.max(0, i - 50);
  return (
    (start ? "…" : "") +
    text.slice(start, start + size) +
    (start + size < text.length ? "…" : "")
  );
}
