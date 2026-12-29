import type { Metadata } from "next";

import type { KitContent } from "./content";

/** A course page's title and address; a course that isn't announced yet stays out of search engines. */
export const kitMeta = (c: KitContent, lang: string, path: string, title: string, description: string): Metadata => ({
  title,
  description,
  alternates: { canonical: `/${lang}${c.kit.path}${path}` },
  ...(!c.open && { robots: { index: false } }),
});
