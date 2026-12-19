/*
 * Real-user speed beacons are answered by cf-worker-entry.mjs (→ Analytics Engine) before Next.js.
 * This route only keeps `next dev` / `next start` from logging 404s for them.
 */
export function POST() {
  return new Response(null, { status: 204 });
}
