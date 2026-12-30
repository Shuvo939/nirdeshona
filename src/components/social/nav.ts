import { STUDIO_SLUGS, type StudioSlug } from "@/lib/tools/studios";

/**
 * Places with the community's own shell (header with icon tabs, side menu, right column): the
 * community, the quotes and the tools. The header, the phone row and the side menu all read their tabs here.
 * `match` decides which tab is active for a path (without the /bn or /en prefix).
 */
export type SocialSpace = "community" | "quotes" | "tools";
export type SocialTabKey = "feed" | "groups" | "blog" | "quotesHome" | "quotesAll" | "quoteAuthors" | "quoteSets" | "toolsHome" | StudioSlug;

export type SocialTab = { key: SocialTabKey; href: string; match: (path: string) => boolean };
export type TabLabels = Partial<Record<SocialTabKey, string>>;

export const SOCIAL_TABS: SocialTab[] = [
  { key: "feed", href: "/community", match: (p) => p === "/community" },
  { key: "groups", href: "/community/groups", match: (p) => p.startsWith("/community/groups") },
  // On blog.nirdeshona.com the address has no "/blog" (/bn/education): anything outside /community is the blog.
  { key: "blog", href: "/blog", match: (p) => p === "/blog" || p.startsWith("/blog/") || !/^\/(community|u|leaderboard)(\/|$)/.test(p) },
];

const under = (base: string) => (p: string) => p === base || p.startsWith(`${base}/`);

const QUOTE_TABS: SocialTab[] = [
  { key: "quotesHome", href: "/quotes", match: (p) => p === "/quotes" },
  { key: "quoteAuthors", href: "/quotes/authors", match: under("/quotes/authors") },
  { key: "quoteSets", href: "/quotes/collections", match: under("/quotes/collections") },
  { key: "quotesHome", href: "/quotes", match: under("/quotes/daily") },
  { key: "quotesHome", href: "/quotes", match: under("/quotes/quiz") },
  // Topics and single quotes belong to "all quotes".
  { key: "quotesAll", href: "/quotes/all", match: under("/quotes") },
];
/** Each studio has its tab; the header of a computer has room for the four most used, a phone's row holds them all. */
const TOOL_TABS: SocialTab[] = [
  { key: "toolsHome", href: "/tools", match: (p) => p === "/tools" },
  ...STUDIO_SLUGS.map((s): SocialTab => ({ key: s, href: `/tools/${s}`, match: under(`/tools/${s}`) })),
];
const SHOWN: SocialTabKey[] = ["quotesHome", "quotesAll", "quoteAuthors", "quoteSets"];

/** `tabs` in the order they are matched; `shown` in the order they stand; `row` is the phones' row where it holds more. */
export const SPACES: Record<SocialSpace, { home: string; tabs: SocialTab[]; shown: SocialTab[]; row?: SocialTab[] }> = {
  community: { home: "/community", tabs: SOCIAL_TABS, shown: SOCIAL_TABS },
  quotes: { home: "/quotes", tabs: QUOTE_TABS, shown: SHOWN.map((k) => QUOTE_TABS.find((t) => t.key === k)!) },
  tools: { home: "/tools", tabs: TOOL_TABS, shown: TOOL_TABS.slice(0, 5), row: TOOL_TABS },
};

/** Addresses under /quotes that are pages of their own, so no topic can take them. */
export const QUOTE_PAGES = ["all", "authors", "collections", "daily", "new", "quiz"] as const;

export function activeTab(space: SocialSpace, path: string): SocialTabKey | null {
  return SPACES[space].tabs.find((t) => t.match(path))?.key ?? null;
}

/** The path without its language prefix: "/bn/blog/x" → "/blog/x". */
export function stripLocale(pathname: string): string {
  const rest = pathname.replace(/^\/(bn|en)(?=\/|$)/, "");
  return rest || "/";
}
