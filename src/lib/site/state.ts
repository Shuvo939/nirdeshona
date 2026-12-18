/*
 * The site switch's state, kept in KV (binding SITE, key "state") and read by cf-worker-entry.mjs
 * (siteOpen) on every request. Keep the rules here and there in step.
 *   { mode: "open" }                       open (also when the key is missing)
 *   { mode: "closed" }                     closed: pages and APIs answer 503
 *   { mode: "closed", until: ISO }         open until then, closed after (a timed opening)
 * While closed, `allow` lets chosen roles and people in: they sign in through the closed page and
 * get a signed cookie (./pass.ts). Super admins always get in. `bots` decides crawlers on their own (unset = "allow": search engines may read pages while closed).
 */
import type { Role } from "@/lib/auth/roles";

export type BotRule = "same" | "allow" | "block";
export type AllowedUser = { id: string; email: string; name: string };
export type SiteAccess = { roles: Role[]; users: AllowedUser[] };
export type SiteState = { mode: "open" | "closed"; until?: string; allow?: SiteAccess; bots?: BotRule; by?: string; at?: string };

export const SITE_PASS_COOKIE = "nd_site_pass";
export const OPEN_HOURS = [2, 6, 24] as const;
export const ALLOWABLE_ROLES = ["student", "teacher", "editor", "admin"] as const satisfies readonly Role[];
export const MAX_ALLOWED_USERS = 50;

export type SiteChange = { kind: "open" } | { kind: "open-for"; hours: number } | { kind: "close" };

export function isSiteOpen(s: SiteState | null, now = Date.now()): boolean {
  if (!s || s.mode !== "closed") return true;
  return typeof s.until === "string" && Date.parse(s.until) > now;
}

/** Whether this account gets through a closed site. */
export function mayEnter(s: SiteState | null, user: { id: string; role: Role }): boolean {
  if (user.role === "super_admin") return true;
  const a = s?.allow;
  return !!a && (a.roles.includes(user.role) || a.users.some((u) => u.id === user.id));
}

/** The new state for a change; who may get in and the bot rule are carried over. */
export function nextState(prev: SiteState | null, change: SiteChange, by: string, now = Date.now()): SiteState {
  const keep = { ...(prev?.allow ? { allow: prev.allow } : {}), ...(prev?.bots ? { bots: prev.bots } : {}), by, at: new Date(now).toISOString() };
  if (change.kind === "open") return { mode: "open", ...keep };
  if (change.kind === "close") return { mode: "closed", ...keep };
  return { mode: "closed", until: new Date(now + change.hours * 3_600_000).toISOString(), ...keep };
}
