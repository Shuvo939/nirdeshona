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
// It also paints the member's last-known photo into --me-img (from the "nd.me" copy the account
// provider keeps), so avatar placeholders show the face at once on a reload instead of a grey circle.
export const accountInitScript = `try{if(document.cookie.split("; ").some(function(c){return c.indexOf("${ACCOUNT_HINT_COOKIE}=")===0})){var h=document.documentElement;h.dataset.account="in";var m=JSON.parse(localStorage.getItem("nd.me")||"null");if(m&&typeof m.image==="string"&&m.image)h.style.setProperty("--me-img","url("+JSON.stringify(m.image)+")");if(m&&m.roles&&m.roles.indexOf("writer")>-1)h.dataset.writer="1"}}catch(e){}`;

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
