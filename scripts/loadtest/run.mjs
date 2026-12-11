#!/usr/bin/env node
/*
 * Starts the load generator, watches the run, then checks the result end to end and writes a report
 * (GitHub step summary + scripts/loadtest/report.json).
 *
 * While it runs, every 30 s: the generator's progress, and on the staging database the number of
 * connections and attempts by status. Afterwards:
 *   - per request type: count, failures, p50/p95/p99 (from the generator);
 *   - staging Worker: requests, errors, CPU p50/p99 (Cloudflare analytics), Durable Object requests,
 *     queue backlog;
 *   - Neon: compute used by the load-test branch;
 *   - database: every started attempt submitted and graded, answers stored, leaderboard complete.
 *
 * Env: LOADGEN_URL, LOADTEST_KEY, STAGING_URL, STAGING_DATABASE_URL, CLOUDFLARE_API_TOKEN,
 *      CLOUDFLARE_ACCOUNT_ID, NEON_API_KEY, NEON_PROJECT_ID, STAGING_BRANCH_ID
 */
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

import postgres from "postgres";

const plan = JSON.parse(readFileSync("scripts/loadtest/plan.json", "utf8"));
const LOADGEN = process.env.LOADGEN_URL;
const KEY = process.env.LOADTEST_KEY;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = postgres(process.env.STAGING_DATABASE_URL, { max: 1, prepare: false });
const startedAt = new Date();
const log = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

async function loadgen(path, init = {}) {
  const res = await fetch(`${LOADGEN}${path}`, { ...init, headers: { "x-loadtest-key": KEY, "content-type": "application/json", ...(init.headers ?? {}) } });
  const text = await res.text();
  if (!res.ok) throw new Error(`${path} → ${res.status} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

async function dbSample() {
  const [c] = await sql`select count(*)::int as n from pg_stat_activity where datname = current_database()`;
  const rows = await sql`select status, count(*)::int as n from exam_attempts where exam_id = ${plan.examId} group by status`;
  return { connections: c.n, attempts: Object.fromEntries(rows.map((r) => [r.status, r.n])) };
}

// 0. A new workers.dev address can take a minute or two to answer.
for (let i = 0; ; i++) {
  // Touches one Durable Object, so a namespace that isn't ready yet shows here, not mid-start.
  const ok = await loadgen("/report?runId=warmup&crowds=1").then(
    (r) => !r.crowdErrors?.length,
    () => false,
  );
  if (ok) break;
  if (i > 40) throw new Error("the load generator did not answer");
  await sleep(5000);
}

// 1. Start.
const crowds = Math.ceil(plan.students / 100);
for (let first = 0; first < crowds; first += 20) {
  await loadgen("/run", { method: "POST", body: JSON.stringify({ base: process.env.STAGING_URL, plan, crowdSize: 100, first, last: first + 20 }) });
}
log(`load generator started: ${plan.students} students in ${crowds} crowds; exam opens ${plan.startsAt}`);

// 2. Watch.
const endBy = Date.parse(plan.startsAt) + (plan.spreadSec + plan.durationMin * 60 + 20 * 60) * 1000;
const samples = [];
let report = null;
while (Date.now() < endBy) {
  await sleep(30_000);
  try {
    report = await loadgen(`/report?runId=${plan.runId}&crowds=${crowds}`);
  } catch (err) {
    log(`report failed: ${err.message}`);
  }
  const db = await dbSample().catch((err) => ({ error: err.message }));
  samples.push({ at: new Date().toISOString(), finished: report?.finished ?? null, ...db });
  log(`finished ${report?.finished ?? "?"}/${plan.students} · phases ${JSON.stringify(report?.phases ?? {})} · db ${JSON.stringify(db)}`);
  if (report && report.finished >= report.students) break;
}

// 3. Let the submit queue and grading drain (up to 10 minutes).
let db = await dbSample();
for (let i = 0; i < 20 && ((db.attempts.in_progress ?? 0) > 0 || (db.attempts.submitted ?? 0) > 0 || (db.attempts.grading ?? 0) > 0); i++) {
  await sleep(30_000);
  db = await dbSample();
  log(`draining: ${JSON.stringify(db.attempts)}`);
}
report = await loadgen(`/report?runId=${plan.runId}&crowds=${crowds}`);
const endedAt = new Date();

// 4. Database checks.
const [answers] = await sql`select count(*)::int as n from attempt_answers a join exam_attempts e on e.id = a.attempt_id where e.exam_id = ${plan.examId} and a.response is not null`;
const [attempts] = await sql`select count(*)::int as n, count(*) filter (where status = 'graded')::int as graded from exam_attempts where exam_id = ${plan.examId}`;
const [peak] = [samples.reduce((m, s) => Math.max(m, s.connections ?? 0), 0)];
const expectedAnswers = (report.ops.autosave?.n ?? 0) - (report.ops.autosave?.failed ?? 0);

// 5. Cloudflare and Neon.
async function cfGraphql(query, variables) {
  const res = await fetch("https://api.cloudflare.com/client/v4/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join("; "));
  return body.data.viewer.accounts[0];
}
const vars = { a: process.env.CLOUDFLARE_ACCOUNT_ID, s: startedAt.toISOString(), e: endedAt.toISOString() };
const one = async (label, q) => {
  try {
    return await cfGraphql(`query($a: string!, $s: Time!, $e: Time!) { viewer { accounts(filter: { accountTag: $a }) { ${q} } } }`, vars);
  } catch (err) {
    log(`cloudflare ${label}: ${err.message}`);
    return null;
  }
};
const w = await one("worker", `x: workersInvocationsAdaptive(limit: 1000, filter: { scriptName: "nirdeshona-staging", datetime_geq: $s, datetime_leq: $e }) { sum { requests errors subrequests } quantiles { cpuTimeP50 cpuTimeP99 } }`);
const qb = await one("queues", `x: queueBacklogAdaptiveGroups(limit: 1000, filter: { datetime_geq: $s, datetime_leq: $e }) { avg { messages } dimensions { queueId } }`);
const sum = (rows, f) => (rows ?? []).reduce((t, r) => t + (f(r) || 0), 0);
const worker = w ? { requests: sum(w.x, (r) => r.sum.requests), errors: sum(w.x, (r) => r.sum.errors), cpuP50: Math.max(0, ...w.x.map((r) => r.quantiles.cpuTimeP50 / 1000)), cpuP99: Math.max(0, ...w.x.map((r) => r.quantiles.cpuTimeP99 / 1000)) } : null;
// Durable Object requests made by the students (autosaves + starts + submits reach one each).
const doRequests = (report.ops.autosave?.n ?? 0) + (report.ops.start?.n ?? 0) + (report.ops.submit?.n ?? 0) + (report.ops["api/me"]?.n ?? 0);
const backlog = qb ? Math.round(Math.max(0, ...qb.x.map((r) => r.avg.messages))) : null;

// Time spent inside the staging Worker per request type (Analytics Engine), to tell server time
// from network time in the students' numbers.
let server = null;
try {
  await sleep(30_000); // analytics arrive within a minute
  const q = `SELECT blob1 AS path, SUM(_sample_interval) AS n,
      quantileExactWeighted(0.5)(double2, _sample_interval) AS p50, quantileExactWeighted(0.95)(double2, _sample_interval) AS p95
    FROM nirdeshona_staging_events
    WHERE timestamp > NOW() - INTERVAL '${Math.ceil((Date.now() - startedAt.getTime()) / 60_000) + 2}' MINUTE
    GROUP BY path ORDER BY n DESC LIMIT 12`;
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/analytics_engine/sql`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
    body: q,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${text.slice(0, 160)}`);
  server = JSON.parse(text).data.map((r) => ({ path: r.path, n: Number(r.n), p50: Math.round(Number(r.p50)), p95: Math.round(Number(r.p95)) }));
} catch (err) {
  log(`server timings: ${err.message}`);
}

let neonCuHours = null;
try {
  const pid = process.env.NEON_PROJECT_ID;
  const key = process.env.NEON_API_KEY;
  const proj = await (await fetch(`https://console.neon.tech/api/v2/projects/${pid}`, { headers: { authorization: `Bearer ${key}` } })).json();
  const hour = (d) => new Date(Math.floor(d.getTime() / 3_600_000) * 3_600_000).toISOString().replace(/\.\d+Z$/, "Z");
  await sleep(60_000); // consumption lags a little
  const q = new URLSearchParams({ project_ids: pid, branch_ids: process.env.STAGING_BRANCH_ID, org_id: proj.project.org_id, granularity: "hourly", metrics: "compute_unit_seconds", from: hour(startedAt), to: hour(new Date(Date.now() + 3_600_000)) });
  const c = await (await fetch(`https://console.neon.tech/api/v2/consumption_history/v2/branches?${q}`, { headers: { authorization: `Bearer ${key}` } })).json();
  neonCuHours = (c.branches?.[0]?.periods ?? []).flatMap((p) => p.consumption).reduce((t, f) => t + (f.metrics.find((m) => m.metric_name === "compute_unit_seconds")?.value ?? 0), 0) / 3600;
} catch (err) {
  log(`neon consumption: ${err.message}`);
}
await sql.end();

// 6. Verdict and report.
const ops = report.ops;
const total = Object.values(ops).reduce((t, o) => t + o.n, 0);
// Sign-in's own per-IP limit (60 a minute) is expected to answer 429 here: every simulated student
// shares the load generator's few addresses. Real students come from many.
const ipLimited = ops["sign-in"]?.status?.["429"] ?? 0;
const failed = Object.values(ops).reduce((t, o) => t + o.failed, 0) - ipLimited;
const started = (ops.start?.n ?? 0) - (ops.start?.failed ?? 0);
const checks = [
  ["Requests that failed", `${failed} of ${total} (${total ? ((failed / total) * 100).toFixed(2) : 0}%)${ipLimited ? ` · plus ${ipLimited} sign-ins stopped by the per-IP limit` : ""}`, total > 0 && failed / total < 0.01],
  ["Autosave p95", `${ops.autosave?.p95 ?? "—"} ms`, (ops.autosave?.p95 ?? Infinity) <= 1000],
  ["Start p95", `${ops.start?.p95 ?? "—"} ms`, (ops.start?.p95 ?? Infinity) <= 3000],
  ["Every started attempt is in the database", `${attempts.n} of ${started}`, attempts.n >= started],
  ["Every attempt graded (submitted or auto-submitted)", `${attempts.graded} of ${attempts.n}`, attempts.graded === attempts.n],
  ["Answers stored", `${answers.n} of ${expectedAnswers} saved`, answers.n >= expectedAnswers * 0.99],
];
const pass = checks.every((c) => c[2]);
const md = [
  `## Load test: ${pass ? "✅ passed" : "❌ needs attention"}`,
  "",
  `${plan.students.toLocaleString("en")} students (${plan.signin} signing in for real), live exam of ${plan.questions.length} MCQs, ${plan.durationMin} min, start spread over ${plan.spreadSec} s. Ran ${startedAt.toISOString()} → ${endedAt.toISOString()}.`,
  "",
  "| Check | Result | |",
  "|---|---|---|",
  ...checks.map(([k, v, ok]) => `| ${k} | ${v} | ${ok ? "✅" : "❌"} |`),
  "",
  "### Requests (seen by the students)",
  "",
  "| Request | Count | Failed | p50 | p95 | p99 | Max |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...Object.entries(ops).map(([k, o]) => `| ${k} | ${o.n} | ${o.failed} | ${o.p50} ms | ${o.p95} ms | ${o.p99} ms | ${o.maxMs} ms |`),
  "",
  "### Time inside the staging Worker (wall time, from Analytics Engine)",
  "",
  ...(server?.length
    ? ["| Path | Count | p50 | p95 |", "|---|---:|---:|---:|", ...server.map((r) => `| \`${r.path}\` | ${r.n} | ${r.p50} ms | ${r.p95} ms |`)]
    : ["Not available."]),
  "",
  "### Platform",
  "",
  `- Load generator: crowds served by Cloudflare at ${Object.entries(report.colos ?? {}).map(([c, n]) => `${c} (${n})`).join(", ") || "—"}`,
  `- Staging Worker: ${worker ? `${worker.requests.toLocaleString("en")} requests, ${worker.errors} errors, CPU p50 ${worker.cpuP50.toFixed(1)} ms, p99 ${worker.cpuP99.toFixed(0)} ms (worst minute)` : "analytics unavailable"}`,
  `- Durable Object requests from the students' actions (at least): ${doRequests.toLocaleString("en")}`,
  `- Largest average queue backlog in a minute (any queue in the account): ${backlog ?? "—"}`,
  `- Neon load-test branch: ${neonCuHours == null ? "—" : `${neonCuHours.toFixed(2)} CU-hours (≈ $${(neonCuHours * 0.106).toFixed(2)})`}, peak ${peak} database connections`,
  "",
  "<details><summary>Failure samples</summary>",
  "",
  ...Object.entries(ops)
    .filter(([, o]) => o.samples?.length)
    .map(([k, o]) => `- **${k}**: ${o.samples.map((s) => "`" + s.replace(/`/g, "'").slice(0, 140) + "`").join(", ")}`),
  "",
  "</details>",
];
writeFileSync("scripts/loadtest/report.json", JSON.stringify({ plan: { ...plan, questions: plan.questions.length }, report, samples, attempts, answers, worker, server, doRequests, backlog, neonCuHours, checks, pass }, null, 2));
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join("\n") + "\n");
console.log(md.join("\n"));
if (!pass) process.exitCode = 1;
