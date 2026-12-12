/**
 * Push subscriptions may only point at the browsers' own push services. Without this a signed-in
 * person could register any https URL and make our server send requests there (a small SSRF).
 * Chrome/Edge/Android use FCM, Firefox Mozilla autopush, Safari Apple, old Edge Windows WNS.
 */
const EXACT = new Set([
  "fcm.googleapis.com",
  "android.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);
const SUFFIXES = [".push.apple.com", ".notify.windows.com"];

export function isPushEndpoint(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return false;
  const host = u.hostname.toLowerCase();
  return EXACT.has(host) || SUFFIXES.some((s) => host.endsWith(s) && host.length > s.length);
}
