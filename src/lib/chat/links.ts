/*
 * The chat's addresses. Disha always opens as a popup, and on phones so does every conversation:
 * a link to one of these opens the chat over the page instead of leaving it (ChatDock), and an
 * address opened directly (a push, an e-mail, a bookmark) lands on a page with `?chat=` (proxy.ts).
 */
export type ChatTarget = "list" | "settings" | "disha" | (string & {});

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const MESSAGES = new RegExp(`^(?:/(?:bn|en))?/messages(?:/(settings|disha|${UUID}))?/?$`, "i");
const TUTOR = /^(?:\/(?:bn|en))?\/study\/tutor\/?$/;
const TARGET = new RegExp(`^(?:list|settings|disha|${UUID})$`, "i");

/** What a messages address opens, or null for any other page. */
export function chatTarget(pathname: string): ChatTarget | null {
  const m = MESSAGES.exec(pathname);
  return m ? (m[1]?.toLowerCase() ?? "list") : null;
}

/** The same for a tapped link; Disha's study address too. */
export function linkTarget(pathname: string): ChatTarget | null {
  return TUTOR.test(pathname) ? "disha" : chatTarget(pathname);
}

/** `?chat=` as written by us; anything else is ignored. */
export const readTarget = (v: string | null): ChatTarget | null => (v && TARGET.test(v) ? v.toLowerCase() : null);

/** Where the popup opens: the page someone came from when it is one of ours, else the home page. */
export function pageUnder(referer: string | null, host: string | null, locale: string): string {
  const home = `/${locale}`;
  if (!referer || !host) return home;
  try {
    const u = new URL(referer);
    const ours = u.host === host && /^\/(bn|en)(\/|$)/.test(u.pathname) && !/^\/(bn|en)\/(login|register|messages|admin)(\/|$)/.test(u.pathname);
    return ours ? u.pathname + u.search : home;
  } catch {
    return home;
  }
}

/** Phones by what the browser says about itself (the popup itself goes by width, below 768px). */
export const isPhone = (h: { get(name: string): string | null }) => h.get("sec-ch-ua-mobile") === "?1" || /\bMobi|iPhone|iPod/i.test(h.get("user-agent") ?? "");
