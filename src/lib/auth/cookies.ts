/*
 * Cookie names shared by the proxy, route handlers and the browser.
 *
 * Better Auth keeps the session in an httpOnly cookie the browser can't read, so the
 * proxy mirrors "a session cookie exists" into a small readable hint cookie. Pages are
 * cached for everyone; the browser asks /api/me for the account only when the hint is set,
 * so anonymous visitors cost no extra request.
 */
export const SESSION_COOKIES = ["nd.session_token", "__Secure-nd.session_token"] as const;
export const ACCOUNT_HINT_COOKIE = "nd.in";

export function hasSessionCookie(get: (name: string) => string | undefined): boolean {
  return SESSION_COOKIES.some((n) => !!get(n));
}

/** Runs before paint: marks <html> when a session hint exists, so CSS can hide the login button (no flash). */
export const accountInitScript = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${ACCOUNT_HINT_COOKIE}=")===0}))document.documentElement.dataset.account="in"}catch(e){}`;

/**
 * Only same-site paths are allowed as a destination after signing in. Parsed the way the browser
 * will read it, so tricks like `/\evil.com` or `/<tab>/evil.com` (both mean //evil.com) fall back.
 */
export function safeNextPath(next: unknown, fallback: string): string {
  if (typeof next !== "string" || !next.startsWith("/") || next.length > 2000) return fallback;
  const base = "https://same-site.invalid";
  try {
    const u = new URL(next, base);
    return u.origin === base ? `${u.pathname}${u.search}${u.hash}` : fallback;
  } catch {
    return fallback;
  }
}
