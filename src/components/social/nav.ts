/**
 * The community's sections, shared by the header tabs, the phone tab bar and the side menu.
 * `match` decides which tab is active for a path (without the /bn or /en prefix).
 */
export type SocialTabKey = "feed" | "qa" | "groups" | "blog";

export type SocialTab = { key: SocialTabKey; href: string; match: (path: string) => boolean };

export const SOCIAL_TABS: SocialTab[] = [
  { key: "feed", href: "/community", match: (p) => p === "/community" },
  { key: "qa", href: "/community/questions", match: (p) => p.startsWith("/community/questions") },
  { key: "groups", href: "/community/groups", match: (p) => p.startsWith("/community/groups") },
  { key: "blog", href: "/blog", match: (p) => p === "/blog" || p.startsWith("/blog/") },
];

/** The path without its language prefix: "/bn/blog/x" → "/blog/x". */
export function stripLocale(pathname: string): string {
  const rest = pathname.replace(/^\/(bn|en)(?=\/|$)/, "");
  return rest || "/";
}
