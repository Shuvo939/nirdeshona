/*
 * The site switch's state, kept in KV (binding SITE, key "state") and read by cf-worker-entry.mjs
 * (siteOpen) on every request. Keep the rules here and there in step.
 *   { mode: "open" }                       open (also when the key is missing)
 *   { mode: "closed" }                     closed: pages and APIs answer 503
 *   { mode: "closed", until: ISO }         open until then, closed after (a timed opening)
 * `pass` is a random token: a browser with the cookie SITE_PASS_COOKIE = pass gets through while
 * closed, so the owner can still use the site and open it again from /admin/site.
 */
export type SiteState = { mode: "open" | "closed"; until?: string; pass?: string; by?: string; at?: string };

export const SITE_PASS_COOKIE = "nd_site_pass";
export const OPEN_HOURS = [2, 6, 24] as const;

export type SiteChange = { kind: "open" } | { kind: "open-for"; hours: number } | { kind: "close" };

export function isSiteOpen(s: SiteState | null, now = Date.now()): boolean {
  if (!s || s.mode !== "closed") return true;
  return typeof s.until === "string" && Date.parse(s.until) > now;
}

/** The new state for a change; the pass and who/when are carried in. */
export function nextState(change: SiteChange, pass: string, by: string, now = Date.now()): SiteState {
  const at = new Date(now).toISOString();
  if (change.kind === "open") return { mode: "open", pass, by, at };
  if (change.kind === "close") return { mode: "closed", pass, by, at };
  return { mode: "closed", until: new Date(now + change.hours * 3_600_000).toISOString(), pass, by, at };
}
