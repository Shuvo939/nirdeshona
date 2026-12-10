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
  /** Plain text (first 6,000 characters) for search. */
  text: string;
  body: string;
};
