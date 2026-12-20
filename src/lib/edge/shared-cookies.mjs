/*
 * One sign-in for nirdeshona.com and its subdomains (blog., admin.). Pure; used by
 * cf-worker-entry.mjs (copied next to it at build) and tested in shared-cookies.test.ts.
 *
 * - Every cookie the site sets for itself (nd.*, nd_*, __Secure-nd.*) gets Domain=nirdeshona.com,
 *   so the browser sends it to every subdomain (Better Auth's session, its cache, the account hint,
 *   the language). Deleting works the same way, so signing out anywhere signs out everywhere.
 * - Logins from before this (cookies only for the exact host) are moved once: the request's own
 *   cookies are set again for the domain, the host-only copies are deleted, and `nd.d` marks that
 *   it's done. If a name arrives twice (host-only + domain), the host-only copy is deleted and the
 *   request keeps the last one (the newer, domain cookie).
 */

export const COOKIE_DOMAIN = "nirdeshona.com";
const MOVED = "nd.d";
const OWN = /^(?:__Secure-)?nd[._]/;
const HTTP_ONLY = /session_token|session_data|dont_remember/;
const YEAR = 31536000;
const MONTH = 2592000;

export function onSharedHost(hostname) {
  return hostname === COOKIE_DOMAIN || hostname.endsWith(`.${COOKIE_DOMAIN}`);
}

function pairs(header) {
  const out = [];
  for (const part of (header || "").split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0) out.push([part.slice(0, i), part.slice(i + 1)]);
  }
  return out;
}

/**
 * For an incoming Cookie header: the header to pass on (each name once, the last copy kept) and
 * the Set-Cookie lines that move or clean up host-only cookies.
 */
export function shareCookies(header) {
  const list = pairs(header);
  const seen = new Map();
  const dup = new Set();
  for (const [name, value] of list) {
    if (seen.has(name)) dup.add(name);
    seen.set(name, value);
  }
  const fix = [];
  const own = [...seen.keys()].filter((n) => OWN.test(n) && n !== MOVED);
  for (const name of own) if (dup.has(name)) fix.push(`${name}=; Path=/; Max-Age=0; Secure`);
  if (!seen.has(MOVED) && own.length) {
    for (const name of own) {
      if (dup.has(name)) continue;
      const age = name.startsWith("nd_") ? YEAR : MONTH;
      fix.push(`${name}=; Path=/; Max-Age=0; Secure`);
      fix.push(`${name}=${seen.get(name)}; Domain=${COOKIE_DOMAIN}; Path=/; Max-Age=${age}; SameSite=Lax; Secure${HTTP_ONLY.test(name) ? "; HttpOnly" : ""}`);
    }
    fix.push(`${MOVED}=1; Domain=${COOKIE_DOMAIN}; Path=/; Max-Age=${YEAR}; SameSite=Lax; Secure`);
  }
  const passOn = [...seen].map(([n, v]) => `${n}=${v}`).join("; ");
  return { header: passOn, fix, changed: dup.size > 0 };
}

/** A Set-Cookie line from the app, with the shared domain added to the site's own cookies. */
export function shareSetCookie(line) {
  const name = line.slice(0, line.indexOf("=")).trim();
  if (!OWN.test(name) || /;\s*domain=/i.test(line)) return line;
  return `${line}; Domain=${COOKIE_DOMAIN}`;
}
