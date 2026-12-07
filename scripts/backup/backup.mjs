#!/usr/bin/env node
/*
 * Database backup and restore drill (.github/workflows/backup.yml; decision of 8 Dec 2026).
 *
 *   node scripts/backup/backup.mjs dump     pg_dump of production inside one repeatable-read snapshot, plus the exact
 *                                           row count of every table in that same snapshot; both go to the R2 bucket
 *                                           nirdeshona-backups (db/<date>.pgc, db/<date>.json). Dumps expire after 90 days.
 *   node scripts/backup/backup.mjs drill    restores the dump just made into an empty database on a temporary Neon
 *                                           branch and checks every table's row count against the snapshot's. The
 *                                           branch is deleted afterwards (and expires in 3 h as a safety net).
 *
 * Production is only read. Env: NEON_DATABASE_URL, NEON_API_KEY, CLOUDFLARE_API_TOKEN, NEON_PROJECT_ID (default:
 * wrangler.jsonc). Needs pg_dump / pg_restore on PATH. Never prints secret values.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, createReadStream, readFileSync, statSync, writeFileSync } from "node:fs";

import postgres from "postgres";

const CF = "https://api.cloudflare.com/client/v4";
const NEON = "https://console.neon.tech/api/v2";
const BUCKET = "nirdeshona-backups";
const DRILL_BRANCH = "restore-drill";
const DRILL_DB = "drill";
const DUMP = "/tmp/nirdeshona.pgc";
const MANIFEST = "/tmp/nirdeshona.json";

const fail = (msg) => {
  console.log(`::error::${msg}`);
  process.exit(1);
};
const mask = (v) => v && console.log(`::add-mask::${v}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const summary = (md) => process.env.GITHUB_STEP_SUMMARY && appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);

function stripJsonc(text) {
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"));
}
const projectId = () => process.env.NEON_PROJECT_ID || stripJsonc(readFileSync("wrangler.jsonc", "utf8")).vars.NEON_PROJECT_ID;

/** Direct (not pooled) connection: a snapshot must stay on one server session. */
function directUrl(raw) {
  const u = new URL(raw.replace(/^postgres(ql)?:/, "http:"));
  u.hostname = u.hostname.replace("-pooler.", ".");
  return u.toString().replace(/^http:/, "postgresql:");
}

function run(cmd, args, { allowFail = false } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["ignore", "inherit", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => (err += d));
    p.on("close", (code) => (code === 0 || allowFail ? resolve({ code, err }) : reject(new Error(`${cmd} exited ${code}: ${err.slice(-800)}`))));
  });
}

async function sha256File(path) {
  const h = createHash("sha256");
  for await (const chunk of createReadStream(path)) h.update(chunk);
  return h.digest("hex");
}

/* ------------------------------------------------------------------ APIs */

async function cf(path, init = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN || fail("CLOUDFLARE_API_TOKEN missing");
  const res = await fetch(`${CF}${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.body && typeof init.body === "string" ? { "content-type": "application/json" } : {}), ...(init.headers ?? {}) } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${(body.errors ?? []).map((e) => `${e.code}: ${e.message}`).join("; ")}`);
  return body.result;
}

async function neon(path, init = {}) {
  const key = process.env.NEON_API_KEY || fail("NEON_API_KEY missing");
  const res = await fetch(`${NEON}${path}`, { ...init, headers: { authorization: `Bearer ${key}`, accept: "application/json", "content-type": "application/json", ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${init.method ?? "GET"} ${path} → ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

async function waitOps(pid) {
  for (let i = 0; i < 80; i++) {
    const { operations } = await neon(`/projects/${pid}/operations?limit=20`);
    if (!operations.some((o) => ["running", "scheduling"].includes(o.status))) return;
    await sleep(3000);
  }
}

async function accountId() {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID;
  const accounts = await cf("/accounts");
  if (!accounts?.length) fail("The Cloudflare token can't see an account.");
  return accounts[0].id;
}

/* ------------------------------------------------------------------ counts */

const TABLES = `
  select n.nspname as schema, c.relname as name
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where c.relkind in ('r', 'p') and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg_%'
  order by 1, 2`;

async function countAll(sql) {
  const tables = await sql.unsafe(TABLES);
  const counts = {};
  for (const t of tables) {
    const ident = `"${t.schema.replaceAll('"', '""')}"."${t.name.replaceAll('"', '""')}"`;
    const [r] = await sql.unsafe(`select count(*)::bigint as n from ${ident}`);
    counts[`${t.schema}.${t.name}`] = Number(r.n);
  }
  return counts;
}

/* ------------------------------------------------------------------ dump */

async function dump() {
  const url = directUrl(process.env.NEON_DATABASE_URL || fail("NEON_DATABASE_URL missing"));
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  const date = new Date().toISOString().slice(0, 10);
  let manifest;
  try {
    // One snapshot for both the counts and pg_dump, so the drill can demand exact equality.
    await sql.begin("isolation level repeatable read read only", async (tx) => {
      const [{ snap }] = await tx`select pg_export_snapshot() as snap`;
      const counts = await countAll(tx);
      const [{ server }] = await tx`select current_setting('server_version') as server`;
      await run("pg_dump", ["--format=custom", "--no-owner", "--no-privileges", `--snapshot=${snap}`, "--file", DUMP, "--dbname", url]);
      manifest = { date, server, takenAt: new Date().toISOString(), tables: Object.keys(counts).length, rows: Object.values(counts).reduce((a, b) => a + b, 0), counts };
    });
  } finally {
    await sql.end();
  }
  manifest.bytes = statSync(DUMP).size;
  manifest.sha256 = await sha256File(DUMP);
  writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`dump: ${manifest.tables} tables, ${manifest.rows} rows, ${(manifest.bytes / 1e6).toFixed(1)} MB, sha256 ${manifest.sha256.slice(0, 16)}…`);

  const acc = await accountId();
  const buckets = (await cf(`/accounts/${acc}/r2/buckets`))?.buckets ?? [];
  if (!buckets.some((b) => b.name === BUCKET)) {
    await cf(`/accounts/${acc}/r2/buckets`, { method: "POST", body: JSON.stringify({ name: BUCKET }) });
    console.log(`r2: bucket ${BUCKET} created`);
  }
  // Dumps hold personal data: keep 90 days, then R2 deletes them by itself.
  await cf(`/accounts/${acc}/r2/buckets/${BUCKET}/lifecycle`, {
    method: "PUT",
    body: JSON.stringify({ rules: [{ id: "expire-db-dumps", enabled: true, conditions: { prefix: "db/" }, deleteObjectsTransition: { condition: { type: "Age", maxAge: 90 * 86_400 } } }] }),
  }).catch((e) => console.log(`::warning::lifecycle rule not set: ${e.message}`));

  for (const [file, key] of [
    [DUMP, `db/${date}.pgc`],
    [MANIFEST, `db/${date}.json`],
  ]) {
    await run("npx", ["wrangler", "r2", "object", "put", `${BUCKET}/${key}`, "--file", file, "--remote"]);
    console.log(`r2: ${key} uploaded`);
  }
  summary(`### Backup ${date}\n\n${manifest.tables} tables · ${manifest.rows.toLocaleString("en")} rows · ${(manifest.bytes / 1e6).toFixed(1)} MB · Postgres ${manifest.server}\n\nR2: \`${BUCKET}/db/${date}.pgc\` (sha256 \`${manifest.sha256}\`)`);
}

/* ------------------------------------------------------------------ drill */

async function drill() {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  if ((await sha256File(DUMP)) !== manifest.sha256) fail("The dump file changed since it was written.");
  const pid = projectId();
  const prod = new URL(process.env.NEON_DATABASE_URL.replace(/^postgres(ql)?:/, "http:"));
  const role = decodeURIComponent(prod.username);

  const { branches } = await neon(`/projects/${pid}/branches`);
  const old = branches.find((b) => b.name === DRILL_BRANCH);
  if (old && !old.default && !old.protected) {
    await neon(`/projects/${pid}/branches/${old.id}`, { method: "DELETE" });
    await waitOps(pid);
  }
  const parent = branches.find((b) => b.default) ?? branches.find((b) => b.name === "production");
  if (!parent) fail("No default Neon branch found.");
  const made = await neon(`/projects/${pid}/branches`, {
    method: "POST",
    body: JSON.stringify({
      branch: { name: DRILL_BRANCH, parent_id: parent.id, init_source: "schema-only", expires_at: new Date(Date.now() + 3 * 3_600_000).toISOString() },
      endpoints: [{ type: "read_write", autoscaling_limit_min_cu: 0.25, autoscaling_limit_max_cu: 2, suspend_timeout_seconds: 300 }],
    }),
  });
  const branchId = made.branch.id;
  try {
    await waitOps(pid);
    // An empty database: the dump brings its own schema, exactly like a real disaster restore.
    await neon(`/projects/${pid}/branches/${branchId}/databases`, { method: "POST", body: JSON.stringify({ database: { name: DRILL_DB, owner_name: role } }) });
    await waitOps(pid);
    const { uri } = await neon(`/projects/${pid}/connection_uri?${new URLSearchParams({ branch_id: branchId, database_name: DRILL_DB, role_name: role, pooled: "false" })}`);
    mask(uri);
    mask(decodeURIComponent(new URL(uri.replace(/^postgres(ql)?:/, "http:")).password));

    const started = Date.now();
    const { code, err } = await run("pg_restore", ["--no-owner", "--no-privileges", "--jobs=4", "--dbname", uri, DUMP], { allowFail: true });
    const minutes = ((Date.now() - started) / 60_000).toFixed(1);
    // Comments on extensions need a superuser: harmless. Anything else is reported.
    const warnings = err
      .split("\n")
      .filter((l) => l.includes("error:") && !/COMMENT ON EXTENSION|must be owner of extension/i.test(l));
    if (code !== 0) console.log(`pg_restore exited ${code}; ${warnings.length} error line(s) beyond extension comments`);

    const sql = postgres(uri, { max: 1, prepare: false, onnotice: () => {} });
    let restored;
    try {
      restored = await countAll(sql);
    } finally {
      await sql.end();
    }
    const diffs = Object.entries(manifest.counts)
      .filter(([t, n]) => restored[t] !== n)
      .map(([t, n]) => `${t}: expected ${n}, restored ${restored[t] ?? "missing"}`);
    const lines = [`### Restore drill ${manifest.date}`, "", `Restored ${Object.keys(restored).length} tables in ${minutes} min into a throw-away branch.`];
    if (warnings.length) lines.push("", "pg_restore errors:", ...warnings.slice(0, 10).map((w) => `- \`${w.slice(0, 200)}\``));
    if (diffs.length) {
      lines.push("", "**Row counts differ:**", ...diffs.slice(0, 30).map((d) => `- ${d}`));
      summary(lines.join("\n"));
      fail(`Restore drill failed: ${diffs.length} table(s) differ.`);
    }
    if (warnings.length) {
      summary(lines.join("\n"));
      fail(`Restore drill failed: pg_restore reported ${warnings.length} error(s).`);
    }
    lines.push("", `**Passed:** every table's row count matches the snapshot (${manifest.rows.toLocaleString("en")} rows).`);
    summary(lines.join("\n"));
    console.log(`drill: passed — ${manifest.tables} tables, ${manifest.rows} rows, ${minutes} min`);
  } finally {
    await neon(`/projects/${pid}/branches/${branchId}`, { method: "DELETE" }).catch((e) => console.log(`::warning::drill branch not deleted (it expires in 3 h): ${e.message}`));
  }
}

const cmd = process.argv[2];
if (cmd === "dump") await dump();
else if (cmd === "drill") await drill();
else fail("usage: backup.mjs dump | drill");
