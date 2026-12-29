import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";

/*
 * What a course of the kit can bring besides lessons. Loaded only when asked for (they are large), and on the server only.
 */

/** Practice sets marked on the server. */
export type KitSets = {
  /** Every set; `n` is its place in its item, from 1 (the first few are free: courses.free_sets). */
  list: { slug: string; title: string; item: string; n: number }[];
  /** Marks what was handed in. `key` is where the result is kept; the rest goes to the learner. Null = no such set. */
  mark: (slug: string, given: string[]) => { key: string; right: number; total: number } | null;
};

/** The course's own ways of showing a part that can be Pro. */
export type KitViews = {
  set?: (slug: string, locale: Locale) => ReactNode;
  challenge?: (key: string, locale: Locale) => ReactNode;
};
