import { usernameProblem, USERNAME_MAX } from "./link";

/**
 * A readable username made from the member's name (or e-mail), like "jahidul.shuvo": letters and
 * digits kept, everything else becomes a dot. Bengali-only names fall back to the e-mail's local part,
 * then to "member". Uniqueness is the caller's job (it adds 2, 3, … when taken). Pure: tested.
 */
export function usernameBase(name: string | null | undefined, email?: string | null): string {
  const clean = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "")
      .replace(/\.{2,}/g, ".")
      .slice(0, USERNAME_MAX - 4)
      .replace(/\.+$/g, "");
  for (const c of [clean(name ?? ""), clean((email ?? "").split("@")[0] ?? "")]) {
    if (c.length >= 3 && !usernameProblem(c)) return c;
    if (c.length > 0 && c.length < 3 && !usernameProblem(`${c}.bd`)) return `${c}.bd`;
  }
  return "member";
}

/** The base, or base + a number, whichever is free (`taken` answers for a batch of candidates). */
export function pickUsername(base: string, taken: Set<string>): string {
  if (!taken.has(base) && !usernameProblem(base)) return base;
  for (let i = 2; i < 10_000; i++) {
    const c = `${base}${i}`;
    if (!taken.has(c) && !usernameProblem(c)) return c;
  }
  return `${base}${Date.now().toString(36)}`;
}
