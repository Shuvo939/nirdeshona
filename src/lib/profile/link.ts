import { href } from "@/lib/utils";

/** Public profile URL: /u/<username>, or /u/<id> when no username is set. */
export function profileHref(locale: string, u: { id: string; username?: string | null }): string {
  return href(locale, `/u/${encodeURIComponent(u.username || u.id)}`);
}

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
const RE = /^[a-z0-9](?:[a-z0-9._]*[a-z0-9])?$/;
const RESERVED = new Set([
  "admin", "administrator", "root", "support", "help", "nirdeshona", "official", "staff", "team", "moderator", "mod",
  "system", "api", "login", "signup", "account", "dashboard", "settings", "u", "user", "users", "null", "undefined", "me",
]);

export type UsernameProblem = "short" | "long" | "chars" | "reserved";

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@/, "").toLowerCase();
}

/** Why a username isn't allowed, or null if its shape is fine (availability is checked separately). */
export function usernameProblem(name: string): UsernameProblem | null {
  if (name.length < USERNAME_MIN) return "short";
  if (name.length > USERNAME_MAX) return "long";
  if (!RE.test(name) || name.includes("..") || name.includes("__")) return "chars";
  // A bare id-looking value would collide with the id fallback.
  if (RESERVED.has(name) || /^[a-z0-9]{24,}$/.test(name)) return "reserved";
  return null;
}
