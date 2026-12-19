export type DocHeading = { depth: number; id: string; text: string };

/** One documentation page in one language, compiled from content/docs by scripts/docs/build.mjs. */
export type DocPage = {
  locale: string;
  section: string;
  slug: string;
  title: string;
  description: string;
  order: number;
  updated: string;
  minutes: number;
  headings: DocHeading[];
  body: string;
};

/** A page without its body: what navigation, lists and the sitemap need (bodies load on demand). */
export type DocMeta = Omit<DocPage, "body">;
