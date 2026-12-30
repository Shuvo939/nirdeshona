/*
 * After a new build went live: opens the most read public pages once, two at a time, so that readers find them made already
 * (docs/SCALE_BUILD.md, PR 7). Which ones: Cloudflare's count of the last day when the token may read it, else the sitemap from its top.
 *
 *   SITE_URL=https://nirdeshona.com CF_ANALYTICS_TOKEN=… CLOUDFLARE_API_TOKEN=… node scripts/ci/warm.mjs
 */
const SITE = (process.env.SITE_URL ?? "https://nirdeshona.com").replace(/\/$/, "");
const HOST = new URL(SITE).hostname;
const UA = "Mozilla/5.0 (compatible; NirdeshonaWarm/1.0; +https://nirdeshona.com)";
const MAX = 100;
const AT_ONCE = 2;
// Personal pages are made for each reader; nothing of them is kept.
const PERSONAL = /^\/(?:bn|en)\/(?:login|signup|settings|account|me|dashboard|admin|search|messages|notifications|exams\/attempt)(?:\/|$)/;
const good = (p) => /^\/(?:bn|en)(?:\/|$)/.test(p) && !PERSONAL.test(p);

async function mostRead(token) {
  const cf = async (path, init = {}) => {
    const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json" } });
    const j = await res.json();
    if (!res.ok || j.errors?.length) throw new Error(j.errors?.[0]?.message ?? res.status);
    return j;
  };
  const zone = (await cf(`/zones?name=${HOST}`)).result?.[0]?.id;
  if (!zone) throw new Error("the token can't see the zone");
  const now = Date.now();
  const at = (ms) => new Date(ms).toISOString();
  const query = `query { viewer { zones(filter: { zoneTag: "${zone}" }) { top: httpRequestsAdaptiveGroups(limit: 300, orderBy: [count_DESC], filter: { datetime_geq: "${at(now - 23 * 3600_000)}", datetime_leq: "${at(now)}", requestSource: "eyeball", edgeResponseStatus: 200, edgeResponseContentTypeName: "html", clientRequestHTTPHost: "${HOST}" }) { dimensions { clientRequestPath } } } } }`;
  return (await cf("/graphql", { method: "POST", body: JSON.stringify({ query }) })).data.viewer.zones[0].top.map((x) => x.dimensions.clientRequestPath);
}

async function fromSitemap() {
  const locs = async (url) => [...(await (await fetch(url, { headers: { "user-agent": UA } })).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const files = (await locs(`${SITE}/sitemap.xml`)).filter((u) => /\/(?:pages|courses)-1\.xml$/.test(u));
  const lists = await Promise.all(files.map(locs));
  return Array.from({ length: MAX }, (_, i) => lists.map((l) => l[i])).flat().filter(Boolean).map((u) => new URL(u).pathname);
}

let paths = [];
for (const token of [process.env.CF_ANALYTICS_TOKEN, process.env.CLOUDFLARE_API_TOKEN].filter(Boolean)) {
  try {
    paths = await mostRead(token);
    if (paths.length) break;
  } catch (e) {
    console.log(`– what is read most: ${e.message}`);
  }
}
const from = paths.length ? "yesterday's most read" : "the sitemap's first";
if (!paths.length) paths = await fromSitemap();

const todo = [...new Set(["/bn", "/en", ...paths])].filter(good).slice(0, MAX);
const all = todo.length;
const took = [];
let failed = 0;
const start = Date.now();
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let p = todo.shift(); p; p = todo.shift()) {
      const t = Date.now();
      const res = await fetch(SITE + p, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20_000) }).then(async (r) => (await r.arrayBuffer(), r)).catch(() => null);
      if (res?.ok) took.push(Date.now() - t);
      else (failed++, console.log(`  ${res?.status ?? "no answer"} ${p}`));
    }
  }),
);
took.sort((a, b) => a - b);
console.log(`✓ ${took.length} of ${all} pages ready (${from}) in ${((Date.now() - start) / 1000).toFixed(0)} s; middle ${took[took.length >> 1] ?? 0} ms, slowest ${took.at(-1) ?? 0} ms${failed ? `; ${failed} did not answer` : ""}`);
