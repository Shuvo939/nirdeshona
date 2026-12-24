import "server-only";

import { revalidateTag, unstable_cache } from "next/cache";

/*
 * Data the same for every visitor, kept across all Workers (OpenNext stores it in R2 with the
 * regional cache in front; tags are checked in D1). The database is read once, then again only
 * when a tag is cleared or the time runs out. Per-isolate `memo()` (lib/memo.ts) stays in front
 * for the hottest few. Never for anything per-user, private or security-related.
 *
 * Results are stored as JSON: dates come back as ISO strings and are turned into Dates again for
 * keys that end in "At" (createdAt, publishedAt …); Maps must be cached as entry arrays.
 */
export const SHARED = {
  /** Sections, categories, topic lists, post counts: cleared when posts or categories change. */
  content: "shared:content",
  /** Levels, subjects, the syllabus tree. */
  syllabus: "shared:syllabus",
} as const;

const DATE_KEY = /At$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function revive<T>(v: T): T {
  if (Array.isArray(v)) return v.map(revive) as T;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    for (const k of Object.keys(o)) {
      const x = o[k];
      if (typeof x === "string" && DATE_KEY.test(k) && ISO.test(x)) o[k] = new Date(x);
      else if (x && typeof x === "object") o[k] = revive(x);
    }
  }
  return v;
}

/** `fn` cached for everyone under `key` (its arguments become part of the key) for `seconds`. */
export function shared<A extends unknown[], R>(key: string, tags: string[], seconds: number, fn: (...args: A) => Promise<R>) {
  const cached = unstable_cache(fn, [key], { revalidate: seconds, tags });
  return async (...args: A): Promise<R> => {
    try {
      return revive(structuredClone(await cached(...args)));
    } catch (err) {
      // Outside a request (scripts, tests) or a cache hiccup: read straight from the source.
      if (err instanceof Error && /static generation store|incrementalCache|outside a request/i.test(err.message)) return fn(...args);
      throw err;
    }
  };
}

/** Something these lists show changed: the next visit reads the database once and refills. */
export function clearShared(...tags: string[]) {
  for (const t of tags) {
    try {
      revalidateTag(t, { expire: 0 });
    } catch (err) {
      console.error("[shared-cache] clear", t, err instanceof Error ? err.message : err);
    }
  }
}
