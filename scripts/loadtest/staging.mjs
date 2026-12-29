#!/usr/bin/env node
/*
 * Staging for the load test (.github/workflows/loadtest.yml). Everything is separate from
 * production: its own Neon branch (schema only — no real users' data), Hyperdrive config, queues,
 * D1 tag cache, Worker (nirdeshona-staging on workers.dev) and load generator Worker.
 *
 *   node scripts/loadtest/staging.mjs neon-up        schema-only branch "loadtest" (expires in 8 h as a safety net),
 *                                                    copies the migration journal, writes STAGING_DATABASE_URL to $GITHUB_ENV (masked)
 *   node scripts/loadtest/staging.mjs cf-up          queues, Hyperdrive, D1; writes wrangler.staging.jsonc and STAGING_URL
 *   node scripts/loadtest/staging.mjs secrets        AUTH_SECRET / INTERNAL_SECRET for the staging Worker (from the workflow env)
 *   node scripts/loadtest/staging.mjs loadgen-config writes scripts/loadtest/loadgen/wrangler.jsonc
 *   node scripts/loadtest/staging.mjs down           deletes the Neon branch, both Workers, Hyperdrive, queues and D1
 *
 * Env: CLOUDFLARE_API_TOKEN, NEON_API_KEY, NEON_DATABASE_URL (production, only to learn the role and database
 * name — never connected to here), NEON_PROJECT_ID (default: wrangler.jsonc). Never prints secret values.
 */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

import postgres from "postgres";

const CF = "https://api.cloudflare.com/client/v4";
const NEON = "https://console.neon.tech/api/v2";
const BRANCH = "loadtest";
const WORKER = "nirdeshona-staging";
const LOADGEN = "nirdeshona-loadgen";
const QUEUES = ["nirdeshona-staging-grading", "nirdeshona-staging-email", "nirdeshona-staging-submit", "nirdeshona-staging-translate", "nirdeshona-staging-qgen", "nirdeshona-staging-disha", "nirdeshona-staging-dlq"];
const HYPERDRIVE = "nirdeshona-staging-db";
const TAG_DB = "nirdeshona-staging-tag-cache";
// Staging's own files: kept between runs (an R2 bucket with files cannot be deleted at once), emptied by themselves after a day.
const BUCKETS = { NEXT_INC_CACHE_R2_BUCKET: "nirdeshona-staging-next-cache", MEDIA_BUCKET: "nirdeshona-staging-media", PRIVATE_BUCKET: "nirdeshona-staging-private" };

const fail = (msg) => {
  console.log(`::error::${msg}`);
  process.exit(1);
};
const mask = (v) => v && console.log(`::add-mask::${v}`);
const setEnv = (k, v) => {
  if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, `${k}=${v}\n`);
  process.env[k] = v;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function stripJsonc(text) {
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
}
const projectId = () => process.env.NEON_PROJECT_ID || stripJsonc(readFileSync("wrangler.jsonc", "utf8")).vars.NEON_PROJECT_ID;

/* ------------------------------------------------------------------ APIs */

async function cf(path, init = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN || fail("CLOUDFLARE_API_TOKEN missing");
  const res = await fetch(`${CF}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) {
    const err = new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${(body.errors ?? []).map((e) => `${e.code}: ${e.message}`).join("; ")}`);
    err.status = res.status;
    throw err;
  }
  return body.result;
}

async function neon(path, init = {}) {
  const key = process.env.NEON_API_KEY || fail("NEON_API_KEY missing");
  const res = await fetch(`${NEON}${path}`, { ...init, headers: { authorization: `Bearer ${key}`, accept: "application/json", "content-type": "application/json", ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return text ? JSON.parse(text) : {};
}

async function accountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const accounts = await cf("/accounts");
  if (!accounts?.length) fail("The Cloudflare token can't see an account.");
  setEnv("CLOUDFLARE_ACCOUNT_ID", accounts[0].id);
  return accounts[0].id;
}

/* ------------------------------------------------------------------ Neon */

function prodParts() {
  const raw = process.env.NEON_DATABASE_URL || fail("NEON_DATABASE_URL missing");
  const u = new URL(raw.replace(/^postgres(ql)?:/, "http:"));
  return { role: decodeURIComponent(u.username), database: decodeURIComponent(u.pathname.slice(1)) || "nirdeshona" };
}

async function waitOps(pid) {
  for (let i = 0; i < 60; i++) {
    const { operations } = await neon(`/projects/${pid}/operations?limit=20`);
    if (!operations.some((o) => ["running", "scheduling"].includes(o.status))) return;
    await sleep(3000);
  }
}

async function neonUp() {
  const pid = projectId();
  const { role, database } = prodParts();
  // Size the branch the way production's autopilot sizes the database for an exam of this many
  // students (src/lib/autopilot/decide.ts → examSize), so the test sees what a real exam gets.
  // Starting at 0.25 CU (11 Dec run) left ~100 connections and slow start/api/me for the whole burst.
  // STAGING_MAX_CU only caps the ceiling (cost guard).
  const { examSize } = await import("../../src/lib/autopilot/decide.ts");
  const size = examSize(Number(process.env.STUDENTS || 0));
  const cap = Number(process.env.STAGING_MAX_CU || size.maxCu);
  const maxCu = Math.max(size.minCu, Math.min(size.maxCu, cap));
  const minCu = size.minCu;
  const { branches } = await neon(`/projects/${pid}/branches`);
  const old = branches.find((b) => b.name === BRANCH);
  if (old) {
    console.log(`neon: deleting the previous ${BRANCH} branch`);
    await neon(`/projects/${pid}/branches/${old.id}`, { method: "DELETE" });
    await waitOps(pid);
  }
  const parent = branches.find((b) => b.default) ?? branches.find((b) => b.name === "production");
  if (!parent) fail("No default Neon branch found.");
  const made = await neon(`/projects/${pid}/branches`, {
    method: "POST",
    body: JSON.stringify({
      branch: { name: BRANCH, parent_id: parent.id, init_source: "schema-only", expires_at: new Date(Date.now() + 8 * 3_600_000).toISOString() },
      endpoints: [{ type: "read_write", autoscaling_limit_min_cu: minCu, autoscaling_limit_max_cu: maxCu, suspend_timeout_seconds: 300 }],
    }),
  });
  const branchId = made.branch.id;
  console.log(`neon: branch ${BRANCH} (${branchId}) created, schema only, ${minCu}–${maxCu} CU (autopilot's exam size), expires in 8 h`);
  await waitOps(pid);
  const { uri } = await neon(`/projects/${pid}/connection_uri?${new URLSearchParams({ branch_id: branchId, database_name: database, role_name: role })}`);
  mask(uri);
  const u = new URL(uri.replace(/^postgres(ql)?:/, "http:"));
  mask(decodeURIComponent(u.password));
  setEnv("STAGING_DATABASE_URL", uri);
  setEnv("STAGING_BRANCH_ID", branchId);

  // A schema-only branch has the tables but an empty migration journal: copy the journal so
  // `db:migrate` (run next) applies only migrations newer than production's.
  const prod = postgres(process.env.NEON_DATABASE_URL, { max: 1, prepare: false, onnotice: () => {} });
  const staging = postgres(uri, { max: 1, prepare: false, onnotice: () => {} });
  try {
    const rows = await prod`select hash, created_at from drizzle.__drizzle_migrations order by id`;
    await staging`create schema if not exists drizzle`;
    await staging`create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)`;
    for (const r of rows) await staging`insert into drizzle.__drizzle_migrations (hash, created_at) values (${r.hash}, ${r.created_at})`;
    console.log(`neon: migration journal copied (${rows.length} entries)`);
  } finally {
    await prod.end();
    await staging.end();
  }
}

async function neonDown() {
  const pid = projectId();
  const { branches } = await neon(`/projects/${pid}/branches`);
  const b = branches.find((x) => x.name === BRANCH);
  if (!b) return console.log("neon: no load-test branch");
  if (b.default || b.protected) fail("Refusing to delete a default or protected branch.");
  await neon(`/projects/${pid}/branches/${b.id}`, { method: "DELETE" });
  console.log(`neon: branch ${BRANCH} deleted`);
}

/* ------------------------------------------------------------------ Cloudflare */

async function cfUp() {
  const acc = await accountId();
  const queues = (await cf(`/accounts/${acc}/queues?per_page=100`)) ?? [];
  for (const name of QUEUES) {
    if (!queues.some((q) => q.queue_name === name)) await cf(`/accounts/${acc}/queues`, { method: "POST", body: JSON.stringify({ queue_name: name }) });
  }
  console.log("cloudflare: staging queues ready");

  const { buckets } = await cf(`/accounts/${acc}/r2/buckets?per_page=1000`);
  for (const name of Object.values(BUCKETS)) {
    if (!buckets.some((b) => b.name === name)) await cf(`/accounts/${acc}/r2/buckets`, { method: "POST", body: JSON.stringify({ name }) });
    await cf(`/accounts/${acc}/r2/buckets/${name}/lifecycle`, {
      method: "PUT",
      body: JSON.stringify({ rules: [{ id: "a-day", enabled: true, conditions: { prefix: "" }, deleteObjectsTransition: { condition: { type: "Age", maxAge: 86_400 } } }] }),
    });
  }
  console.log("cloudflare: staging buckets ready (files go after a day)");

  const raw = process.env.STAGING_DATABASE_URL || fail("STAGING_DATABASE_URL missing (run neon-up first)");
  const u = new URL(raw.replace(/^postgres(ql)?:/, "http:"));
  const origin = {
    scheme: "postgres",
    host: u.hostname.replace("-pooler.", "."),
    port: Number(u.port || 5432),
    database: decodeURIComponent(u.pathname.slice(1)),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
  };
  // Hyperdrive's default pool is 60 connections: both 20k runs stalled there (peak 71–75) while the
  // database had room for far more. Size the pool for the branch's smallest size (decide.ts → poolFor).
  const { examSize, poolFor } = await import("../../src/lib/autopilot/decide.ts");
  const origin_connection_limit = poolFor(examSize(Number(process.env.STUDENTS || 0)).minCu);
  const configs = (await cf(`/accounts/${acc}/hyperdrive/configs`)) ?? [];
  let hd = configs.find((c) => c.name === HYPERDRIVE);
  const body = JSON.stringify({ name: HYPERDRIVE, origin, origin_connection_limit });
  if (hd) hd = await cf(`/accounts/${acc}/hyperdrive/configs/${hd.id}`, { method: "PUT", body });
  else hd = await cf(`/accounts/${acc}/hyperdrive/configs`, { method: "POST", body });
  console.log(`cloudflare: hyperdrive ${HYPERDRIVE} → ${origin.host}, pool ${hd?.origin_connection_limit ?? origin_connection_limit} connections`);

  const dbs = (await cf(`/accounts/${acc}/d1/database?name=${TAG_DB}`)) ?? [];
  const tag = dbs.find((d) => d.name === TAG_DB) ?? (await cf(`/accounts/${acc}/d1/database`, { method: "POST", body: JSON.stringify({ name: TAG_DB }) }));

  const sub = await cf(`/accounts/${acc}/workers/subdomain`);
  const url = `https://${WORKER}.${sub.subdomain}.workers.dev`;
  setEnv("STAGING_URL", url);
  setEnv("LOADGEN_URL", `https://${LOADGEN}.${sub.subdomain}.workers.dev`);

  // wrangler.staging.jsonc: production's config with staging names, no domains, no cron, high rate limits.
  const c = stripJsonc(readFileSync("wrangler.jsonc", "utf8"));
  c.name = WORKER;
  c.workers_dev = true;
  delete c.routes;
  delete c.triggers;
  c.vars = { ...c.vars, NEXT_PUBLIC_SITE_URL: url, STAGING: "1", R2_BUCKET_NAME: BUCKETS.MEDIA_BUCKET, R2_PRIVATE_BUCKET_NAME: BUCKETS.PRIVATE_BUCKET };
  // The admin and the blog stay on staging's own address instead of moving to the live hosts.
  delete c.vars.ADMIN_HOST;
  delete c.vars.BLOG_HOST;
  c.r2_buckets = c.r2_buckets.map((b) => ({ ...b, bucket_name: BUCKETS[b.binding] ?? fail(`no staging bucket for ${b.binding}`) }));
  c.services = [{ binding: "WORKER_SELF_REFERENCE", service: WORKER }];
  // localConnectionString is only for the build's local platform proxy; deployed staging uses the id.
  c.hyperdrive = [{ ...c.hyperdrive[0], binding: "HYPERDRIVE", id: hd.id }];
  c.d1_databases = [{ binding: "NEXT_TAG_CACHE_D1", database_name: TAG_DB, database_id: tag.uuid }];
  c.analytics_engine_datasets = [{ binding: "ANALYTICS", dataset: "nirdeshona_staging_events" }];
  // Staging is always open: it must not follow production's site switch.
  delete c.kv_namespaces;
  c.queues = {
    producers: c.queues.producers.map((p) => ({ ...p, queue: p.queue.replace("nirdeshona-", "nirdeshona-staging-") })),
    consumers: c.queues.consumers.map((q) => ({ ...q, queue: q.queue.replace("nirdeshona-", "nirdeshona-staging-"), dead_letter_queue: "nirdeshona-staging-dlq" })),
  };
  // One load generator shares a few IP addresses: per-IP limits would only measure themselves.
  c.ratelimits = c.ratelimits.map((r, i) => ({ ...r, namespace_id: String(2001 + i), simple: { limit: 100000, period: 60 } }));
  writeFileSync("wrangler.staging.jsonc", JSON.stringify(c, null, 2));
  console.log(`cloudflare: wrangler.staging.jsonc written; staging URL ${url}`);
}

async function putSecrets() {
  const acc = await accountId();
  for (const name of ["AUTH_SECRET", "INTERNAL_SECRET"]) {
    const v = process.env[`STAGING_${name}`] || fail(`STAGING_${name} missing`);
    await cf(`/accounts/${acc}/workers/scripts/${WORKER}/secrets`, { method: "PUT", body: JSON.stringify({ name, text: v, type: "secret_text" }) });
  }
  console.log("cloudflare: staging secrets set");
}

function loadgenConfig() {
  const base = readFileSync("wrangler.jsonc", "utf8").match(/"compatibility_date":\s*"([^"]+)"/)[1];
  writeFileSync(
    "scripts/loadtest/loadgen/wrangler.jsonc",
    JSON.stringify(
      {
        name: LOADGEN,
        main: "worker.mjs",
        compatibility_date: base,
        // Public fetch to staging's workers.dev address (one account's Workers may call each other this way).
        compatibility_flags: ["nodejs_compat", "global_fetch_strictly_public"],
        workers_dev: true,
        durable_objects: { bindings: [{ name: "CROWD", class_name: "Crowd" }] },
        migrations: [{ tag: "v1", new_sqlite_classes: ["Crowd"] }],
        limits: { cpu_ms: 30000 },
        observability: { enabled: true },
      },
      null,
      2,
    ),
  );
  console.log("loadgen: wrangler.jsonc written");
}

async function cfDown() {
  const acc = await accountId();
  // Queues refuse to go while a Worker consumes them: detach the consumers first.
  const queues = (await cf(`/accounts/${acc}/queues?per_page=100`)) ?? [];
  const ours = queues.filter((q) => QUEUES.includes(q.queue_name));
  for (const q of ours) {
    const consumers = (await cf(`/accounts/${acc}/queues/${q.queue_id}/consumers`).catch(() => [])) ?? [];
    for (const c of consumers) await cf(`/accounts/${acc}/queues/${q.queue_id}/consumers/${c.consumer_id}`, { method: "DELETE" }).catch((e) => console.log(e.message));
  }
  for (const name of [LOADGEN, WORKER]) {
    try {
      await cf(`/accounts/${acc}/workers/scripts/${name}?force=true`, { method: "DELETE" });
      console.log(`cloudflare: worker ${name} deleted`);
    } catch (e) {
      console.log(`cloudflare: worker ${name}: ${e.status === 404 ? "not found" : e.message}`);
    }
  }
  const configs = (await cf(`/accounts/${acc}/hyperdrive/configs`)) ?? [];
  for (const c of configs.filter((c) => c.name === HYPERDRIVE)) await cf(`/accounts/${acc}/hyperdrive/configs/${c.id}`, { method: "DELETE" }).catch((e) => console.log(e.message));
  // The dead-letter queue last.
  for (const q of [...ours].sort((a, b) => Number(a.queue_name.endsWith("-dlq")) - Number(b.queue_name.endsWith("-dlq"))))
    await cf(`/accounts/${acc}/queues/${q.queue_id}`, { method: "DELETE" }).catch((e) => console.log(e.message));
  const dbs = (await cf(`/accounts/${acc}/d1/database?name=${TAG_DB}`)) ?? [];
  for (const d of dbs.filter((d) => d.name === TAG_DB)) await cf(`/accounts/${acc}/d1/database/${d.uuid}`, { method: "DELETE" }).catch((e) => console.log(e.message));
  console.log("cloudflare: staging resources removed");
}

const cmd = process.argv[2];
if (cmd === "neon-up") await neonUp();
else if (cmd === "cf-up") await cfUp();
else if (cmd === "secrets") await putSecrets();
else if (cmd === "loadgen-config") loadgenConfig();
else if (cmd === "down") {
  await cfDown().catch((e) => console.log(`::warning::${e.message}`));
  await neonDown();
} else fail(`unknown command ${cmd}`);
