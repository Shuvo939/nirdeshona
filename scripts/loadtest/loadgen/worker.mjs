// Load generator for the staging Worker (scripts/loadtest; deployed only by .github/workflows/loadtest.yml).
// Each Crowd Durable Object plays up to 100 students through a live exam, the way the browser does:
// (sign in) → exam page (+ /api/me) → start → exam runner → one autosave per answer → submit
// (or walk away and let the server deadline submit) → result page. It records the latency and status
// of every request. Requests go to staging's public workers.dev address, like a browser's would
// (compatibility flag global_fetch_strictly_public).
import { DurableObject } from "cloudflare:workers";

const BUCKETS = [25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000, 30000, Infinity];
const CONCURRENCY = 6; // Workers' open-connection limit per invocation
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const b64url = (buf) => b64(buf).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hmac = async (secret, text) => {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(text));
};
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rand = (a, b) => a + Math.random() * (b - a);

/*
 * A crowd's object. Students are in Bangladesh, so crowds are created in Asia-Pacific
 * (locationHint); the hint only matters when an object is created.
 */
const crowd = (env, runId, i, hint = true) => env.CROWD.get(env.CROWD.idFromName(`${runId}:${i}`), hint ? { locationHint: "apac" } : undefined);

/**
 * Start one crowd. Objects in a namespace deployed seconds ago can answer "internal error" for a
 * moment: retry with a pause, and as a last resort without the location hint. start() is
 * idempotent, so a retry after a lost answer does no harm.
 */
async function startCrowd(env, runId, i, cfg) {
  let last;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      return await crowd(env, runId, i, attempt < 4).start(cfg);
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
    }
  }
  throw last;
}

/** Same derivation as scripts/loadtest/seed.mjs. */
const tokenFor = async (key, i) => hex(await hmac(key, `session:${i}`)).slice(0, 32);

const loadgen = {
  async fetch(req, env) {
    try {
      return await this.route(req, env);
    } catch (err) {
      return Response.json({ error: String(err?.stack || err).slice(0, 600) }, { status: 500 });
    }
  },
  async route(req, env) {
    if (req.headers.get("x-loadtest-key") !== env.LOADTEST_KEY) return new Response("forbidden", { status: 403 });
    const url = new URL(req.url);
    if (req.method === "POST" && url.pathname === "/run") {
      // Called in slices (first..last crowd) so one request never runs long.
      const { base, plan, crowdSize = 100, first = 0, last } = await req.json();
      const crowds = Math.ceil(plan.students / crowdSize);
      const end = Math.min(crowds, last ?? crowds);
      for (let c = first; c < end; c += 10) {
        await Promise.all(
          Array.from({ length: Math.min(10, end - c) }, (_, k) => {
            const i = c + k;
            return startCrowd(env, plan.runId, i, { base, plan, from: i * crowdSize, to: Math.min(plan.students, (i + 1) * crowdSize) });
          }),
        );
      }
      return Response.json({ crowds });
    }
    if (req.method === "GET" && url.pathname === "/report") {
      const runId = url.searchParams.get("runId");
      const crowds = Number(url.searchParams.get("crowds"));
      const parts = [];
      for (let c = 0; c < crowds; c += 50) {
        parts.push(
          ...(await Promise.all(
            Array.from({ length: Math.min(50, crowds - c) }, (_, k) =>
              crowd(env, runId, c + k)
                .report()
                .catch((e) => ({ error: String(e) })),
            ),
          )),
        );
      }
      return Response.json(merge(parts));
    }
    return new Response("not found", { status: 404 });
  },
};
export default loadgen;

function merge(parts) {
  const ops = {};
  const phases = {};
  const colos = {};
  let students = 0;
  let finished = 0;
  const errors = [];
  for (const p of parts) {
    if (p.error) {
      errors.push(p.error);
      continue;
    }
    students += p.students;
    if (p.colo) colos[p.colo] = (colos[p.colo] ?? 0) + 1;
    finished += p.finished;
    for (const [k, v] of Object.entries(p.phases)) phases[k] = (phases[k] ?? 0) + v;
    for (const [name, m] of Object.entries(p.ops)) {
      const o = (ops[name] ??= { n: 0, failed: 0, totalMs: 0, maxMs: 0, hist: BUCKETS.map(() => 0), status: {}, samples: [] });
      o.n += m.n;
      o.failed += m.failed;
      o.totalMs += m.totalMs;
      o.maxMs = Math.max(o.maxMs, m.maxMs);
      m.hist.forEach((h, i) => (o.hist[i] += h));
      for (const [s, n] of Object.entries(m.status)) o.status[s] = (o.status[s] ?? 0) + n;
      if (o.samples.length < 5) o.samples.push(...m.samples.slice(0, 5 - o.samples.length));
    }
  }
  const pct = (o, q) => {
    const target = o.n * q;
    let seen = 0;
    for (let i = 0; i < BUCKETS.length; i++) {
      seen += o.hist[i];
      if (seen >= target) return BUCKETS[i] === Infinity ? o.maxMs : BUCKETS[i];
    }
    return o.maxMs;
  };
  const out = {};
  for (const [name, o] of Object.entries(ops)) {
    out[name] = { n: o.n, failed: o.failed, avgMs: o.n ? Math.round(o.totalMs / o.n) : 0, p50: pct(o, 0.5), p95: pct(o, 0.95), p99: pct(o, 0.99), maxMs: o.maxMs, status: o.status, samples: o.samples };
  }
  return { students, finished, phases, colos, ops: out, crowdErrors: errors.slice(0, 5) };
}

export class Crowd extends DurableObject {
  async start(cfg) {
    if (await this.ctx.storage.get("cfg")) return true; // already started (a retried call)
    const { plan, from, to } = cfg;
    const startAt = Date.parse(plan.startsAt);
    const students = [];
    for (let i = from; i < to; i++) {
      const signin = i < plan.signin;
      students.push({
        i,
        phase: signin ? "signin" : "page",
        // Arrive in the two minutes before the exam opens (sign-ins earlier, before the last minute).
        next: signin ? Date.now() + rand(0, Math.max(10_000, startAt - Date.now() - 60_000)) : Math.max(Date.now(), startAt - rand(0, 120_000)),
        cookies: {},
        submit: Math.random() < 0.85,
      });
    }
    this.cfg = cfg;
    this.students = students;
    this.ops = {};
    // Where this crowd runs and which Cloudflare location serves staging to it (for the report).
    const trace = await fetch(`${cfg.base}/cdn-cgi/trace`)
      .then((r) => r.text())
      .catch(() => "");
    this.colo = /colo=(\w+)/.exec(trace)?.[1] ?? "?";
    await this.ctx.storage.put({ cfg, students, ops: {}, colo: this.colo });
    await this.ctx.storage.setAlarm(Date.now() + 100);
    return true;
  }

  async load() {
    if (!this.cfg) {
      const got = await this.ctx.storage.get(["cfg", "students", "ops"]);
      this.cfg = got.get("cfg");
      this.students = got.get("students") ?? [];
      this.ops = got.get("ops") ?? {};
      this.colo = (await this.ctx.storage.get("colo")) ?? "?";
    }
  }

  async report() {
    await this.load();
    const phases = {};
    for (const s of this.students) phases[s.phase] = (phases[s.phase] ?? 0) + 1;
    return { students: this.students.length, finished: this.students.filter((s) => s.phase === "done").length, phases, ops: this.ops, colo: this.colo };
  }

  async alarm() {
    await this.load();
    const now = Date.now();
    const due = this.students.filter((s) => s.phase !== "done" && s.next <= now);
    let k = 0;
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (k < due.length) {
          const s = due[k++];
          try {
            await this.step(s);
          } catch (err) {
            this.note("step", 0, 0, String(err).slice(0, 160));
            s.next = Date.now() + 5000;
          }
        }
      }),
    );
    await this.ctx.storage.put({ students: this.students, ops: this.ops });
    const left = this.students.filter((s) => s.phase !== "done");
    if (left.length) await this.ctx.storage.setAlarm(Math.max(Date.now() + 200, Math.min(...left.map((s) => s.next))));
  }

  note(op, status, ms, sample) {
    const o = (this.ops[op] ??= { n: 0, failed: 0, totalMs: 0, maxMs: 0, hist: BUCKETS.map(() => 0), status: {}, samples: [] });
    o.n++;
    o.totalMs += ms;
    o.maxMs = Math.max(o.maxMs, ms);
    o.hist[BUCKETS.findIndex((b) => ms <= b)]++;
    o.status[status] = (o.status[status] ?? 0) + 1;
    if (!status || status >= 400) {
      o.failed++;
      if (sample && o.samples.length < 5) o.samples.push(`${status}: ${sample}`);
    }
  }

  async call(s, op, path, init = {}) {
    const { base } = this.cfg;
    const headers = { origin: base, "user-agent": "nirdeshona-loadtest", ...(init.headers ?? {}) };
    const jar = Object.entries(s.cookies).map(([k, v]) => `${k}=${v}`).join("; ");
    if (jar) headers.cookie = jar;
    const started = Date.now();
    let res;
    let body = "";
    try {
      res = await fetch(base + path, { method: init.method ?? "GET", headers, body: init.body, redirect: "manual" });
      body = await res.text();
    } catch (err) {
      this.note(op, 0, Date.now() - started, String(err).slice(0, 160));
      return null;
    }
    this.note(op, res.status, Date.now() - started, body.slice(0, 160));
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = c.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const gone = attrs.some((a) => /max-age=0\b/i.test(a)) || value === "";
      if (gone) delete s.cookies[name];
      else s.cookies[name] = value;
    }
    return { status: res.status, body };
  }

  async sessionCookie(s) {
    const token = await tokenFor(this.env.LOADTEST_KEY, s.i);
    const sig = b64(await hmac(this.env.AUTH_SECRET, token));
    const name = this.cfg.base.startsWith("https:") ? "__Secure-nd.session_token" : "nd.session_token";
    s.cookies[name] = encodeURIComponent(`${token}.${sig}`);
  }

  /** The site's own captcha (lib/captcha.ts), minted with staging's secret: the real check still runs. */
  async captcha() {
    const now = Date.now();
    const payload = b64url(enc.encode(JSON.stringify({ n: crypto.randomUUID(), i: now - 3000, e: now + 600_000 })));
    const sig = b64url(await hmac(`captcha:${this.env.AUTH_SECRET}`, `${payload}|7`));
    return { "x-captcha-token": `${payload}.${sig}`, "x-captcha-answer": "7" };
  }

  async step(s) {
    const { plan } = this.cfg;
    const startAt = Date.parse(plan.startsAt);
    const deadlineOf = () => s.startedAt + plan.durationMin * 60_000;
    switch (s.phase) {
      case "signin": {
        const r = await this.call(s, "sign-in", "/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json", ...(await this.captcha()) },
          body: JSON.stringify({ email: `lt-${s.i}@loadtest.invalid`, password: this.env.SIGNIN_PASSWORD || "loadtest-password-1" }),
        });
        if (!r || r.status >= 400) await this.sessionCookie(s); // carry on as a signed-in student either way
        s.phase = "page";
        s.next = Math.max(Date.now(), startAt - rand(0, 120_000));
        return;
      }
      case "page": {
        if (!Object.keys(s.cookies).some((k) => k.endsWith("session_token"))) await this.sessionCookie(s);
        await this.call(s, "exam page", `/bn/exams/${plan.slug}`, { headers: { accept: "text/html" } });
        await this.call(s, "api/me", "/api/me");
        s.phase = "start";
        s.next = Math.max(Date.now(), startAt + rand(0, plan.spreadSec * 1000));
        return;
      }
      case "start": {
        const r = await this.call(s, "start", `/api/exams/${plan.examId}/start`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        const id = r && r.status < 400 ? JSON.parse(r.body).attemptId : null;
        if (!id) {
          s.tries = (s.tries ?? 0) + 1;
          if (s.tries > 5) s.phase = "done";
          s.next = Date.now() + 5000;
          return;
        }
        s.attemptId = id;
        s.startedAt = Date.now();
        s.order = plan.questions.map((_, k) => k).sort(() => Math.random() - 0.5);
        s.q = 0;
        s.phase = "runner";
        s.next = Date.now();
        return;
      }
      case "runner": {
        await this.call(s, "runner page", `/bn/exams/attempt/${s.attemptId}`, { headers: { accept: "text/html" } });
        s.think = (plan.durationMin * 60_000 * rand(0.5, 0.9)) / plan.questions.length;
        s.phase = "answer";
        s.next = Date.now() + s.think * rand(0.5, 1.5);
        return;
      }
      case "answer": {
        const q = plan.questions[s.order[s.q]];
        const pick = Math.random() < 0.6 ? q.right : q.wrong[Math.floor(Math.random() * q.wrong.length)];
        await this.call(s, "autosave", `/api/attempts/${s.attemptId}/answer`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ items: [{ questionId: q.id, response: { optionIds: [pick] }, timeSpentMs: Math.round(s.think) }] }),
        });
        s.q++;
        if (s.q < plan.questions.length) {
          // Like a student watching the clock: the last answers go in before time is up.
          s.next = Math.min(Date.now() + s.think * rand(0.5, 1.5), deadlineOf() - rand(15_000, 45_000));
        } else if (s.submit) {
          s.phase = "submit";
          s.next = Date.now() + rand(1000, 10_000);
        } else {
          // Walks away: the attempt's Durable Object submits it at the deadline.
          s.phase = "result";
          s.next = deadlineOf() + rand(60_000, 180_000);
        }
        return;
      }
      case "submit": {
        await this.call(s, "submit", `/api/attempts/${s.attemptId}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        s.phase = "result";
        s.next = Date.now() + rand(5000, 60_000);
        return;
      }
      case "result": {
        await this.call(s, "result page", `/bn/exams/attempt/${s.attemptId}`, { headers: { accept: "text/html" } });
        s.phase = "done";
        return;
      }
    }
  }
}
