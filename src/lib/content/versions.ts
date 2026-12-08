/*
 * Language versions of a post (pure helpers, no database).
 *
 * A post is one piece of writing; each `articles` row is its version in one language. A post's id is
 * the id of its original version, so the Bangla/English thread, reactions and counters that were
 * keyed on the original article keep working unchanged.
 */

export type VersionLocale = "bn" | "en";

/** Fingerprint of an original's title + body: a translation stores it to notice when the original changes. */
export async function contentHash(title: string, body: string): Promise<string> {
  const data = new TextEncoder().encode(`${title.trim()}\n\n${body.replace(/\r\n/g, "\n").trim()}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type VersionRow = { id: string; locale: string; translationOf: string | null; postId: string | null };

export type LinkConflict = {
  articleId: string;
  reason: "missing_original" | "chain" | "same_language" | "duplicate_language";
  detail: string;
};

export type LinkPlan = {
  /** Posts to create (id = the original version's article id). */
  newPosts: { id: string; originalLocale: string }[];
  /** Rows to point at a post. */
  links: { articleId: string; postId: string; translationStatus: "original" | "human" }[];
  /** Rows left alone because linking them would mean guessing; reported for a person to decide. */
  conflicts: LinkConflict[];
  /** Rows that already had a post. */
  alreadyLinked: number;
};

/**
 * Plans the move of existing articles into posts, using only links an editor made (`translationOf`).
 * Never guesses: an article without `translationOf` becomes its own post, and anything ambiguous
 * (a translation of a translation, a "translation" in the same language, a second version in a
 * language the post already has) is left unlinked and reported. Idempotent: rows that already
 * have a post are counted and skipped, so running it again plans nothing new.
 */
export function planPostLinks(rows: VersionRow[], existingPostIds: Iterable<string> = []): LinkPlan {
  const sorted = [...rows].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const byId = new Map(sorted.map((r) => [r.id, r]));
  const posts = new Set(existingPostIds);
  const occupied = new Set<string>(); // `${postId}|${locale}`
  const plan: LinkPlan = { newPosts: [], links: [], conflicts: [], alreadyLinked: 0 };
  const postOf = new Map<string, string>(); // article id -> post id (existing or planned)

  for (const r of sorted) {
    if (r.postId) {
      plan.alreadyLinked++;
      occupied.add(`${r.postId}|${r.locale}`);
      postOf.set(r.id, r.postId);
    }
  }

  const isRoot = (r: VersionRow) => !r.translationOf || !byId.has(r.translationOf);

  // Originals first, so translations can find their post.
  for (const r of sorted) {
    if (r.postId || !isRoot(r)) continue;
    if (r.translationOf && !byId.has(r.translationOf)) {
      plan.conflicts.push({ articleId: r.id, reason: "missing_original", detail: `translation_of ${r.translationOf} not found; kept as its own post` });
    }
    const key = `${r.id}|${r.locale}`;
    if (!posts.has(r.id)) {
      plan.newPosts.push({ id: r.id, originalLocale: r.locale });
      posts.add(r.id);
    }
    occupied.add(key);
    postOf.set(r.id, r.id);
    plan.links.push({ articleId: r.id, postId: r.id, translationStatus: "original" });
  }

  for (const r of sorted) {
    if (r.postId || isRoot(r)) continue;
    const parent = byId.get(r.translationOf!)!;
    if (parent.translationOf && byId.has(parent.translationOf)) {
      plan.conflicts.push({ articleId: r.id, reason: "chain", detail: `${parent.id} is itself a translation of ${parent.translationOf}` });
      continue;
    }
    if (parent.locale === r.locale) {
      plan.conflicts.push({ articleId: r.id, reason: "same_language", detail: `${parent.id} is also "${r.locale}"` });
      continue;
    }
    const postId = postOf.get(parent.id);
    if (!postId) continue; // unreachable: every root got a post above
    const key = `${postId}|${r.locale}`;
    if (occupied.has(key)) {
      plan.conflicts.push({ articleId: r.id, reason: "duplicate_language", detail: `post ${postId} already has a "${r.locale}" version` });
      continue;
    }
    occupied.add(key);
    postOf.set(r.id, postId);
    plan.links.push({ articleId: r.id, postId, translationStatus: "human" });
  }
  return plan;
}

/** Where a reader on /<uiLocale> should land for a post, given its published versions. */
export function pickVersion<T extends { locale: string }>(versions: T[], uiLocale: string, originalLocale: string | null): T | null {
  return versions.find((v) => v.locale === uiLocale) ?? versions.find((v) => v.locale === originalLocale) ?? versions[0] ?? null;
}

/**
 * hreflang map for a version's page: only when the post has more than one published version, and
 * only published ones (an unpublished or missing translation never gets an hreflang). x-default
 * points at the original, or Bangla when the original isn't published.
 */
export function hreflangs(versions: { locale: string; url: string }[], originalLocale: string | null): Record<string, string> | null {
  if (versions.length < 2) return null;
  const out: Record<string, string> = {};
  for (const v of versions) out[v.locale] = v.url;
  out["x-default"] = (originalLocale && out[originalLocale]) || out.bn || versions[0].url;
  return out;
}
