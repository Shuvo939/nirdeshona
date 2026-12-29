import "server-only";

import { and, desc, eq, gt, ilike, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/lib/db";
import { contentIndex } from "@/lib/db/schema";
import { likePattern, normalizeQuery, searchWords, stemOf } from "@/lib/search/variants";

export type Found = { kind: string; ref: string; locale: "bn" | "en"; title: string; sub: string | null; path: string; byMember: boolean };
type Ask = {
  /** Signed in: also what only members see. */
  member?: boolean;
  kinds?: string[];
  limit?: number;
  /** Any of the words is enough (things close to what was asked). */
  any?: boolean;
};

/** With the same words, what one can open and use comes before what mentions them in passing. */
const FIRST = ["tool", "category", "page", "course", "exam", "group", "ict-lab"];
const LAST = ["quote", "quote-author", "day", "guide"];

let filled = false;
/** False only in the minutes between the first release with an index and its first matching. */
export async function indexReady(): Promise<boolean> {
  if (!filled) filled = (await db.select({ k: contentIndex.kind }).from(contentIndex).limit(1)).length > 0;
  return filled;
}

/**
 * Things on the site about these words: what may be seen, what isn't over, Nirdeshona's own before members' posts.
 * Titles are looked through first; the words inside only when no title fits.
 */
export async function findContent(q: string, lang: "bn" | "en", { member = false, kinds, limit = 5, any = false }: Ask = {}): Promise<Found[]> {
  const words = searchWords(normalizeQuery(q)).map((w) => [...new Set([w, stemOf(w)])]);
  if (!words.length) return [];
  const has = (cols: (typeof contentIndex.title | typeof contentIndex.sub | typeof contentIndex.body)[], w: string[]) => or(...cols.flatMap((c) => w.map((f) => ilike(c, likePattern(f)))))!;
  const title = sql`(${sql.join(words.map((w) => sql`(case when ${has([contentIndex.title], w)} then 1 else 0 end)`), sql` + `)})`;
  const run = (cols: Parameters<typeof has>[0]) => {
    const each: SQL[] = words.map((w) => has(cols, w));
    return db
      .select({ kind: contentIndex.kind, ref: contentIndex.ref, locale: contentIndex.locale, title: contentIndex.title, sub: contentIndex.sub, path: contentIndex.path, byMember: contentIndex.byMember })
      .from(contentIndex)
      .where(
        and(
          member ? inArray(contentIndex.access, ["all", "member"]) : eq(contentIndex.access, "all"),
          // Kept answers are looked up by their own keys (lib/help/learned.ts).
          ne(contentIndex.kind, "learned"),
          or(eq(contentIndex.locale, lang), contentIndex.alone),
          or(isNull(contentIndex.endsAt), gt(contentIndex.endsAt, new Date())),
          kinds && inArray(contentIndex.kind, kinds),
          any ? or(...each) : and(...each),
        ),
      )
      .orderBy(contentIndex.byMember, desc(title), sql`case when ${inArray(contentIndex.kind, FIRST)} then 0 when ${inArray(contentIndex.kind, LAST)} then 2 else 1 end`, desc(sql`${contentIndex.locale} = ${lang}`), sql`length(${contentIndex.title})`)
      .limit(limit * 4);
  };
  let rows = await run([contentIndex.title, contentIndex.sub]);
  if (!rows.length && !any) rows = await run([contentIndex.title, contentIndex.sub, contentIndex.body]);
  // Not five of the same kind when others fit too.
  const seen = new Map<string, number>();
  const first: typeof rows = [];
  const rest: typeof rows = [];
  for (const r of rows) {
    const n = (seen.get(r.kind) ?? 0) + 1;
    seen.set(r.kind, n);
    (n <= 2 || kinds?.length === 1 ? first : rest).push(r);
  }
  return [...first, ...rest].slice(0, limit).map((r) => ({ ...r, locale: r.locale === "en" ? "en" : "bn" }));
}
