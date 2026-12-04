#!/usr/bin/env node
/*
 * Cloudflare setup for the deploy workflow (.github/workflows/deploy.yml).
 * Idempotent: every run checks what exists and only creates what is missing.
 *
 *   node scripts/ci/cloudflare.mjs prepare   queues + Hyperdrive + D1 tag cache; writes the ids into wrangler.jsonc
 *                                            (CI workspace only) and CLOUDFLARE_ACCOUNT_ID / NEXT_TAG_CACHE
 *                                            into $GITHUB_ENV
 *   node scripts/ci/cloudflare.mjs secrets   Worker secrets (generates AUTH_SECRET / INTERNAL_SECRET once)
 *   node scripts/ci/cloudflare.mjs domains   attaches nirdeshona.com + www.nirdeshona.com to the Worker
 *
 * Env: CLOUDFLARE_API_TOKEN (required), NEON_DATABASE_URL (prepare, first run), optional provider keys.
 * Never prints secret values.
 */
import { randomBytes } from "node:crypto";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const API = process.env.CF_API_BASE ?? "https://api.cloudflare.com/client/v4"; // override only for tests
const WORKER = "nirdeshona";
const QUEUES = ["nirdeshona-grading", "nirdeshona-email", "nirdeshona-dlq"];
const HYPERDRIVE = "nirdeshona-db";
const TAG_DB = "nirdeshona-tag-cache"; // D1, for instant page revalidation (OpenNext tag cache)
const ZONE = "nirdeshona.com";
const HOSTS = ["nirdeshona.com", "www.nirdeshona.com"];
// Secrets copied from the workflow environment when present (empty ones are skipped).
const PASS_THROUGH = [
  "RESEND_API_KEY",
  "BREVO_API_KEY",
  "GEMINI_API_KEY",
  "DEEPSEEK_API_KEY",
  "GROQ_API_KEY",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
];
const GENERATED = ["AUTH_SECRET", "INTERNAL_SECRET"];

const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) fail("CLOUDFLARE_API_TOKEN is missing — add it under GitHub → Settings → Secrets and variables → Actions.");

function fail(msg) {
  console.log(`::error::${msg}`);
  process.exit(1);
}

async function cf(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    const why = (body.errors ?? []).map((e) => `${e.code}: ${e.message}`).join("; ") || res.statusText;
    const err = new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${why}`);
    err.status = res.status;
    throw err;
  }
  return body.result;
}

async function accountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const accounts = await cf("/accounts");
  if (!accounts?.length) fail("The API token can't see any account (needs Account Settings: Read).");
  if (accounts.length > 1) console.log(`Several accounts visible; using "${accounts[0].name}". Set CLOUDFLARE_ACCOUNT_ID to choose.`);
  return accounts[0].id;
}

async function prepare(acc) {
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, `CLOUDFLARE_ACCOUNT_ID=${acc}\n`);

  // Queues
  const queues = (await cf(`/accounts/${acc}/queues?per_page=100`)) ?? [];
  for (const name of QUEUES) {
    if (queues.some((q) => q.queue_name === name)) console.log(`queue ${name}: exists`);
    else {
      await cf(`/accounts/${acc}/queues`, { method: "POST", body: JSON.stringify({ queue_name: name }) });
      console.log(`queue ${name}: created`);
    }
  }

  // Hyperdrive → Neon (direct, non-pooled endpoint)
  const configs = (await cf(`/accounts/${acc}/hyperdrive/configs`)) ?? [];
  let hd = configs.find((c) => c.name === HYPERDRIVE);
  if (hd) console.log(`hyperdrive ${HYPERDRIVE}: exists (${hd.id})`);
  else {
    const raw = process.env.NEON_DATABASE_URL;
    if (!raw) fail("NEON_DATABASE_URL is missing — add the Neon connection string (database 'nirdeshona') as a GitHub secret.");
    const u = new URL(raw.replace(/^postgres(ql)?:/, "http:"));
    const origin = {
      scheme: "postgres",
      host: u.hostname.replace("-pooler.", "."), // Hyperdrive pools itself; use Neon's direct endpoint
      port: Number(u.port || 5432),
      database: decodeURIComponent(u.pathname.slice(1)) || "nirdeshona",
      user: decodeURIComponent(u.username),
      password: decodeURIComponent(u.password),
    };
    hd = await cf(`/accounts/${acc}/hyperdrive/configs`, { method: "POST", body: JSON.stringify({ name: HYPERDRIVE, origin }) });
    console.log(`hyperdrive ${HYPERDRIVE}: created (${hd.id}) → ${origin.host}/${origin.database}`);
  }

  const file = "wrangler.jsonc";
  const text = readFileSync(file, "utf8");
  let next = text.replace(/"id":\s*"[^"]*"(\s*,\s*"localConnectionString")/, `"id": "${hd.id}"$1`);
  if (next === text && !text.includes(hd.id)) fail("Could not find the hyperdrive id field in wrangler.jsonc");

  // D1 tag cache. Optional: without it, cached pages refresh on their time limit instead of at once.
  const tagDb = await tagCacheDb(acc);
  if (tagDb) {
    const block = `"d1_databases": [{ "binding": "NEXT_TAG_CACHE_D1", "database_name": "${TAG_DB}", "database_id": "${tagDb}" }],\n  `;
    if (!next.includes("NEXT_TAG_CACHE_D1")) next = next.replace(/"hyperdrive":\s*\[/, (m) => block + m);
    if (!next.includes(tagDb)) fail("Could not add the D1 binding to wrangler.jsonc");
    if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, "NEXT_TAG_CACHE=d1\n");
  }
  writeFileSync(file, next);
}

async function tagCacheDb(acc) {
  try {
    const list = (await cf(`/accounts/${acc}/d1/database?name=${TAG_DB}`)) ?? [];
    const found = list.find((d) => d.name === TAG_DB);
    if (found) {
      console.log(`d1 ${TAG_DB}: exists (${found.uuid})`);
      return found.uuid;
    }
    const made = await cf(`/accounts/${acc}/d1/database`, { method: "POST", body: JSON.stringify({ name: TAG_DB }) });
    console.log(`d1 ${TAG_DB}: created (${made.uuid})`);
    return made.uuid;
  } catch (err) {
    console.log(`::warning::D1 tag cache unavailable (${err.message}). Pages will refresh on their time limit. Give the API token "D1: Edit" to enable instant refresh.`);
    return null;
  }
}

async function secrets(acc) {
  const existing = new Set(((await cf(`/accounts/${acc}/workers/scripts/${WORKER}/secrets`)) ?? []).map((s) => s.name));
  const put = (name, text) => cf(`/accounts/${acc}/workers/scripts/${WORKER}/secrets`, { method: "PUT", body: JSON.stringify({ name, text, type: "secret_text" }) });
  for (const name of GENERATED) {
    if (existing.has(name)) console.log(`secret ${name}: kept`);
    else {
      await put(name, randomBytes(32).toString("hex"));
      console.log(`secret ${name}: generated`);
    }
  }
  for (const name of PASS_THROUGH) {
    const v = process.env[name];
    if (!v) {
      console.log(`secret ${name}: ${existing.has(name) ? "kept" : "not provided"}`);
      continue;
    }
    await put(name, v);
    console.log(`secret ${name}: set`);
  }
}

async function domains(acc) {
  const zones = await cf(`/zones?name=${ZONE}`);
  const zone = zones?.[0];
  if (!zone) {
    console.log(`::warning::Zone ${ZONE} is not in this Cloudflare account (or the token lacks Zone: Read). Add the domain in the dashboard.`);
    return;
  }
  const current = (await cf(`/accounts/${acc}/workers/domains?zone_id=${zone.id}`)) ?? [];
  for (const hostname of HOSTS) {
    const found = current.find((d) => d.hostname === hostname);
    if (found?.service === WORKER) {
      console.log(`domain ${hostname}: attached`);
      continue;
    }
    if (found) {
      console.log(`::warning::${hostname} is attached to Worker "${found.service}". Left as is.`);
      continue;
    }
    try {
      await cf(`/accounts/${acc}/workers/domains`, {
        method: "PUT",
        body: JSON.stringify({ environment: "production", hostname, service: WORKER, zone_id: zone.id }),
      });
      console.log(`domain ${hostname}: attached`);
    } catch (e) {
      console.log(`::warning::${hostname}: ${e.message}. If a DNS record already exists for it, delete that record in the dashboard and re-run.`);
    }
  }
}

const cmd = process.argv[2];
const acc = await accountId();
if (cmd === "prepare") await prepare(acc);
else if (cmd === "secrets") await secrets(acc);
else if (cmd === "domains") await domains(acc);
else fail(`unknown command ${cmd}`);
