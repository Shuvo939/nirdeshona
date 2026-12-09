import type { Dict } from "@/lib/i18n/dict";

import type { Category } from "./lexicon";

type L = Dict["moderation"];

/** "abuse and threat" → the reader's words, plus the guidance for the first (most serious) one. */
export function describe(categories: Category[], L: L): { labels: string; guide: string } {
  const cats = categories.length ? categories.slice(0, 2) : (["abuse"] as Category[]);
  return { labels: cats.map((c) => L.labels[c]).join(L.and), guide: L.guide[cats[0]] };
}

/** The sentence a writer sees when their text is blocked or needs a second thought. */
export function explain(kind: "block" | "warn", categories: Category[], L: L): string {
  const { labels, guide } = describe(categories, L);
  return L[kind].replace("{labels}", labels).replace("{guide}", guide);
}
