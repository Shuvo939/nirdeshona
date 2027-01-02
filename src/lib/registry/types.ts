/*
 * The one list of what Nirdeshona has to know about itself (docs/DISHA_DATA.md). A connector says where a
 * kind of content is read, what of it is taken, who may see it, its address and which changes touch it.
 * Disha, search and personalisation use the same rows, so nothing is gathered three times.
 */

/** Who may see it. Anything a connector doesn't say is never shown: there is no default. */
export type Access = "all" | "member" | `course:${string}`;

export type Doc = {
  ref: string;
  locale: "bn" | "en";
  /** Written in this language only. */
  alone?: boolean;
  access: Access;
  title: string;
  sub?: string | null;
  /** Markdown or plain words; markup is taken off before it is kept. */
  body?: string | null;
  path: string;
  /** Slugs of the syllabus. */
  level?: string | null;
  subject?: string | null;
  chapter?: string | null;
  /** Always at hand in the reader's browser (an editor's answer). */
  core?: boolean;
  byMember?: boolean;
  startsAt?: Date | null;
  endsAt?: Date | null;
};

export type Connector = {
  kind: string;
  /** In the admin's words. */
  label: string;
  /** The tables it reads as its own; empty for content that lives in the code. */
  tables: string[];
  /** Who sees it, said in words for the admin and the docs. */
  who: string;
  /** Everything (null) or just these: only what may be shown comes back, so what is missing is taken out. */
  read: (refs: string[] | null) => Promise<Doc[]>;
  /** For a kind that may hold tens of thousands: its ids after this one, in order, so everything is compared a page at a time and never lies in memory at once (a Worker has 128 MB). */
  ids?: (after: string | null, n: number) => Promise<string[]>;
  /** Other things whose address or access hang on these. */
  touches?: (refs: string[]) => Promise<{ kind: string; refs: string[] }[]>;
};
