/*
 * How long staging takes to answer pages it has not served yet (server work, no edge cache): run before the browser tests.
 *   STAGING_URL=… node scripts/loadtest/first-requests.mjs
 */
const SITE = process.env.STAGING_URL;
const pages = ["/bn/login", "/bn/search?q=ict", "/en/courses", "/bn/english-2nd", "/bn/ict", "/bn/exams", "/bn/quotes", "/bn/tools", "/bn/blog", "/bn/verify-login"];
for (const round of [1, 2]) {
  const ms = [];
  for (const p of pages) {
    const t = performance.now();
    const res = await fetch(`${SITE}${p}${p.includes("?") ? "&" : "?"}n=${Date.now()}`, { headers: { "user-agent": "Mozilla/5.0 (compatible; NirdeshonaSmoke/1.0)" } });
    await res.arrayBuffer();
    ms.push(Math.round(performance.now() - t));
    console.log(`${round} ${res.status} ${ms.at(-1)} ms ${p}`);
  }
  console.log(`round ${round}: median ${[...ms].sort((a, b) => a - b)[ms.length >> 1]} ms, slowest ${Math.max(...ms)} ms`);
}
