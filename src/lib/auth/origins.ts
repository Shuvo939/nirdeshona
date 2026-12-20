/*
 * Origins Better Auth trusts for CSRF checks and for redirect targets (password-reset and
 * e-mail links send their token to `redirectTo` / `callbackURL`). Keep this list exact:
 * a wildcard such as `https://*.workers.dev` would let anyone who registers a subdomain
 * receive another person's reset token.
 */
// The admin and the blog have their own addresses; one sign-in covers them all (src/lib/edge/shared-cookies.mjs).
const PRODUCTION = ["https://nirdeshona.com", "https://www.nirdeshona.com", "https://admin.nirdeshona.com", "https://blog.nirdeshona.com"];

export function trustedOrigins(siteUrl: string): string[] {
  let site: string | null = null;
  try {
    site = new URL(siteUrl).origin;
  } catch {
    site = null;
  }
  const list = new Set(PRODUCTION);
  if (site) list.add(site); // the deployed site itself (production, staging or local)
  // Local development only: the dev server may move between ports.
  if (site && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(site)) list.add("http://localhost:*");
  return [...list];
}
