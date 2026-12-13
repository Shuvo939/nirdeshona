/*
 * Site switch: opens or closes nirdeshona.com (run by .github/workflows/site.yml).
 * Writes the KV key "state" that cf-worker-entry.mjs (siteOpen) reads. A closed site answers every
 * page and API with a 503 "closed for now" page and skips the 3-hourly database cron, so Neon's
 * compute can suspend. Takes effect within about a minute.
 *
 *   CLOUDFLARE_API_TOKEN=… node scripts/ci/site.mjs open        always open
 *   CLOUDFLARE_API_TOKEN=… node scripts/ci/site.mjs open 6      open for 6 hours, then closed again
 *   CLOUDFLARE_API_TOKEN=… node scripts/ci/site.mjs close       closed until opened
 *   CLOUDFLARE_API_TOKEN=… node scripts/ci/site.mjs status
 */
const NAMESPACE = "36fc39e6ba814a88bab4e954122ebe24"; // wrangler.jsonc → kv_namespaces SITE
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) throw new Error("CLOUDFLARE_API_TOKEN is not set");
const [action = "status", hoursArg] = process.argv.slice(2);

async function cf(path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...init.headers } });
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path.replace(/accounts\/[^/]+/, "accounts/…")} → ${res.status} ${await res.text()}`);
  return res;
}

let account = process.env.CLOUDFLARE_ACCOUNT_ID;
if (!account) {
  const { result } = await (await cf("/accounts")).json();
  if (!result?.length) throw new Error("The token sees no Cloudflare account");
  account = result[0].id;
}
const key = `/accounts/${account}/storage/kv/namespaces/${NAMESPACE}/values/state`;

let state;
if (action === "open" && hoursArg) {
  const hours = Number(hoursArg);
  if (!(hours > 0 && hours <= 24 * 30)) throw new Error(`Hours must be between 1 and 720, got "${hoursArg}"`);
  state = { mode: "closed", until: new Date(Date.now() + hours * 3_600_000).toISOString() };
} else if (action === "open") state = { mode: "open" };
else if (action === "close") state = { mode: "closed" };
else if (action !== "status") throw new Error(`Unknown action "${action}" (open [hours] | close | status)`);

// Keep who may get in while closed and the bot rule (set on /admin/site), and note who changed it.
if (state) {
  const old = await fetch(`https://api.cloudflare.com/client/v4${key}`, { headers: { authorization: `Bearer ${token}` } });
  const prev = old.ok ? JSON.parse(await old.text()) : {};
  if (prev.allow) state.allow = prev.allow;
  if (prev.bots) state.bots = prev.bots;
  state.by = "github";
  state.at = new Date().toISOString();
}
if (state) await cf(key, { method: "PUT", headers: { "content-type": "text/plain" }, body: JSON.stringify(state) });

// KV reads can lag a write by up to a minute, so after a change report what was written.
let s = state;
if (!s) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${key}`, { headers: { authorization: `Bearer ${token}` } });
  const now = res.status === 404 ? null : await res.text();
  s = now ? JSON.parse(now) : null;
}
const open = !s || s.mode !== "closed" || (s.until && Date.parse(s.until) > Date.now());
const line = !s || s.mode === "open" ? "OPEN (always)" : s.until && open ? `OPEN until ${s.until} (UTC), closed after` : "CLOSED";
console.log(`Site: ${line}${state ? " — takes effect within about a minute" : ""}`);
if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### nirdeshona.com is ${line}\n`);
}
