// Worker entry: the OpenNext handler plus Durable Objects, Queue consumers and cron.
// Copied into .open-next/ by `npm run cf:build`.
// All real work happens in Next.js route handlers under /api/internal/*,
// called in-process (no network hop) and protected by INTERNAL_SECRET.
// @ts-ignore — generated at build time
import handler from "./worker.js";
// @ts-ignore — provided by workerd
import { DurableObject } from "cloudflare:workers";

/**
 * View counter buffer (one instance, "global"). Each article view is checked against
 * "one per visitor per item per day" here instead of in Postgres, and the totals are
 * written to the database once an hour by the cron — so readers never wake the database
 * just to count a view. See src/lib/views.ts.
 */
export class ViewBuffer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "create table if not exists hits (day text not null, type text not null, id text not null, visitor text not null, primary key (day, type, id, visitor))",
    );
    this.sql.exec("create table if not exists pending (type text not null, id text not null, n integer not null, primary key (type, id))");
  }

  /** true = a new view (first from this visitor today). */
  hit(day, type, id, visitor) {
    const res = this.sql.exec("insert or ignore into hits (day, type, id, visitor) values (?, ?, ?, ?)", day, type, id, visitor);
    if (!res.rowsWritten) return false;
    this.sql.exec("insert into pending (type, id, n) values (?, ?, 1) on conflict (type, id) do update set n = n + 1", type, id);
    return true;
  }

  /** Hand over the counts waiting to be written, and forget them. */
  take() {
    const rows = this.sql.exec("select type, id, n from pending").toArray();
    this.sql.exec("delete from pending");
    return rows;
  }

  /** Put counts back when the database write failed. */
  giveBack(rows) {
    for (const r of rows) {
      this.sql.exec("insert into pending (type, id, n) values (?, ?, ?) on conflict (type, id) do update set n = n + excluded.n", r.type, r.id, r.n);
    }
  }

  /** Visitors older than the given day are no longer needed for the once-a-day rule. */
  purge(beforeDay) {
    this.sql.exec("delete from hits where day < ?", beforeDay);
  }
}

/**
 * Small durable store for operations state that must not wake the database: the database
 * autopilot's settings, its decision log and the cached live-exam schedule (one instance, "main").
 * See src/lib/ops/store.ts.
 */
export class OpsStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("create table if not exists kv (key text primary key, value text not null)");
    this.sql.exec("create table if not exists log (id integer primary key autoincrement, at text not null, kind text not null, value text not null)");
  }

  get(key) {
    const row = this.sql.exec("select value from kv where key = ?", key).toArray()[0];
    return row ? JSON.parse(row.value) : null;
  }

  put(key, value) {
    this.sql.exec("insert into kv (key, value) values (?, ?) on conflict (key) do update set value = excluded.value", key, JSON.stringify(value));
    return true;
  }

  /** Append to the log; keeps the newest 1000 entries. */
  append(kind, value) {
    this.sql.exec("insert into log (at, kind, value) values (?, ?, ?)", new Date().toISOString(), kind, JSON.stringify(value));
    this.sql.exec("delete from log where id <= (select max(id) - 1000 from log)");
    return true;
  }

  recent(kind, limit) {
    return this.sql
      .exec("select id, at, value from log where kind = ? order by id desc limit ?", kind, Math.min(200, limit || 50))
      .toArray()
      .map((r) => ({ id: r.id, at: r.at, ...JSON.parse(r.value) }));
  }
}

const EXAM_GRACE_MS = 30_000; // same as GRACE_MS in src/lib/exam/service.ts
const RESEND_MS = 10 * 60_000;
const MAX_SENDS = 12;

/**
 * One running exam attempt (named by the attempt id). While the exam runs, the student's answers,
 * time per question, "review later" flags and tab events live here instead of in Postgres, so a
 * live exam with thousands of students causes almost no database traffic. The server deadline is
 * an alarm: when it fires (deadline + grace) the attempt closes and goes to the submit queue,
 * whether or not the browser is still open. The queue consumer drains this object, writes
 * everything to Postgres in batches and calls done(), which deletes the storage.
 * See src/lib/exam/live.ts.
 */
export class ExamAttempt extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.m = undefined;
  }

  // Tables are created by init() only, so a request for an unknown attempt id writes nothing.
  load() {
    if (this.m !== undefined) return this.m;
    let rows = [];
    try {
      rows = this.sql.exec("select k, v from meta").toArray();
    } catch {
      return null; // no tables yet
    }
    if (rows.length === 0) return null; // not cached: init() may come next
    const m = Object.fromEntries(rows.map((r) => [r.k, JSON.parse(r.v)]));
    m.qset = new Set(m.questions);
    this.m = m;
    return m;
  }

  put(k, v) {
    this.sql.exec("insert into meta (k, v) values (?, ?) on conflict (k) do update set v = excluded.v", k, JSON.stringify(v));
    if (this.m) this.m[k] = v;
  }

  /** Idempotent. `seed` carries answers already in Postgres (attempts started before this object existed). */
  async init(meta, seed) {
    const have = this.load();
    if (have) return { status: have.status };
    this.sql.exec("create table if not exists meta (k text primary key, v text not null)");
    this.sql.exec(
      "create table if not exists answers (qid text primary key, response text, time_ms integer not null default 0, flagged integer not null default 0, saved_at integer)",
    );
    this.sql.exec("create table if not exists events (at integer not null, type text not null)");
    for (const [k, v] of Object.entries({ ...meta, status: "open", sends: 0 })) this.put(k, v);
    for (const a of seed ?? []) {
      this.sql.exec(
        "insert or replace into answers (qid, response, time_ms, flagged, saved_at) values (?, ?, ?, ?, ?)",
        a.questionId,
        a.response == null ? null : JSON.stringify(a.response),
        a.timeSpentMs ?? 0,
        a.flagged ? 1 : 0,
        Date.now(),
      );
    }
    this.m = undefined;
    await this.ctx.storage.setAlarm(meta.expiresAt + EXAM_GRACE_MS);
    return { status: "open" };
  }

  check(userId, now) {
    const m = this.load();
    if (!m) return { error: "uninitialized" };
    if (userId && m.userId !== userId) return { error: "not_yours" };
    if (m.status !== "open" || now > m.expiresAt + EXAM_GRACE_MS) return { error: "closed" };
    return { m };
  }

  /** Autosave: answer (undefined = unchanged, null = cleared), cumulative time (only grows, capped), flag. */
  save(userId, items) {
    const now = Date.now();
    const { m, error } = this.check(userId, now);
    if (error) return { error };
    if (!Array.isArray(items) || items.some((p) => !m.qset.has(p.questionId))) return { error: "invalid" };
    const cap = m.expiresAt - m.startedAt;
    for (const p of items) {
      const old = this.sql.exec("select response, time_ms, flagged from answers where qid = ?", p.questionId).toArray()[0];
      const response = p.response !== undefined ? (p.response === null ? null : JSON.stringify(p.response)) : (old?.response ?? null);
      const time = Math.max(old?.time_ms ?? 0, typeof p.timeSpentMs === "number" ? Math.min(Math.round(p.timeSpentMs), cap) : 0);
      const flagged = typeof p.flagged === "boolean" ? (p.flagged ? 1 : 0) : (old?.flagged ?? 0);
      this.sql.exec(
        "insert or replace into answers (qid, response, time_ms, flagged, saved_at) values (?, ?, ?, ?, ?)",
        p.questionId,
        response,
        time,
        flagged,
        p.response !== undefined ? now : (old?.saved_at ?? null),
      );
    }
    return { ok: true, savedAt: now };
  }

  /** Tab switches, paste and connection changes (live exams). Kept small. */
  event(userId, type) {
    const { error } = this.check(userId, Date.now());
    if (error) return { error };
    const [{ n }] = this.sql.exec("select count(*) as n from events").toArray();
    if (n < 500) this.sql.exec("insert into events (at, type) values (?, ?)", Date.now(), String(type).slice(0, 40));
    return { ok: true };
  }

  /** What the exam page needs to resume. */
  snapshot(userId) {
    const m = this.load();
    if (!m) return { error: "uninitialized" };
    if (userId && m.userId !== userId) return { error: "not_yours" };
    const open = m.status === "open" && Date.now() <= m.expiresAt + EXAM_GRACE_MS;
    return { status: open ? "open" : "closed", answers: this.rows() };
  }

  rows() {
    return this.sql
      .exec("select qid, response, time_ms, flagged from answers")
      .toArray()
      .map((r) => ({ questionId: r.qid, response: r.response == null ? null : JSON.parse(r.response), timeSpentMs: r.time_ms, flagged: !!r.flagged }));
  }

  /** The student pressed submit (or the page's clock ran out): close and hand over to the queue. */
  async submit(userId) {
    const m = this.load();
    if (!m) return { error: "uninitialized" };
    if (userId && m.userId !== userId) return { error: "not_yours" };
    if (m.status === "open") {
      this.put("status", "closed");
      this.put("closedAt", Date.now());
      await this.enqueue();
    }
    return { status: "closed" };
  }

  async enqueue() {
    const sends = (this.m?.sends ?? 0) + 1;
    this.put("sends", sends);
    let sent = false;
    try {
      await this.env.SUBMIT_QUEUE.send({ attemptId: this.m.attemptId });
      sent = true;
    } catch (err) {
      console.log(`exam-attempt ${this.m.attemptId}: queue send failed: ${err}`);
    }
    // Safety net: if nothing calls done() in time, send again (the consumer is idempotent).
    if (sends < MAX_SENDS) await this.ctx.storage.setAlarm(Date.now() + (sent ? RESEND_MS : 5_000));
  }

  async alarm() {
    const m = this.load();
    if (!m) return;
    if (m.status === "open") {
      this.put("status", "closed");
      this.put("closedAt", Date.now());
    }
    await this.enqueue();
  }

  /** For the queue consumer / cron: close (no more saves) and return everything. */
  drain() {
    const m = this.load();
    if (!m) return null;
    if (m.status === "open") {
      this.put("status", "closed");
      this.put("closedAt", Date.now());
    }
    const events = this.sql
      .exec("select at, type from events order by at")
      .toArray()
      .map((e) => ({ at: new Date(e.at).toISOString(), type: e.type }));
    return { attemptId: m.attemptId, userId: m.userId, answers: this.rows(), events };
  }

  /** Written to Postgres: forget everything. */
  async done() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.m = undefined;
    return true;
  }
}

/* ------------------------------------------------------------------ edge HTML cache */

// Public pages (ISR) are kept in this data centre's cache for a few minutes, so a busy page is
// rendered once per data centre instead of once per visitor: no SSR CPU, no R2 read, no database.
// Only full-page GETs whose response is ISR-cacheable (s-maxage, no Set-Cookie) are stored. The
// deploy version is part of the key, so a deploy never serves HTML that points at old JS files.
// Staff edits show up within EDGE_TTL (pages are also revalidated by Next as before).
const EDGE_TTL = 180;
const NO_EDGE = /^\/(?:api|_next|__)|^\/(?:bn|en)\/(?:admin|dashboard|account|login|signup|forgot-password|reset-password|verify-login|welcome|search)(?:\/|$)|\/(?:attempt|learn|quiz|certificates)(?:\/|$)/;
// Dynamic pages (they read searchParams, so Next sends no-store) whose HTML is still the same for
// every visitor: the exams and courses lists. Anything about the viewer loads in the browser.
const SHARED_EDGE = /^\/(?:bn|en)\/(?:exams|courses)\/?$/;
// Public profiles differ only for signed-in viewers (report button, own profile, staff view of a
// banned account), so they are cached and served for anonymous visitors only.
const ANON_EDGE = /^\/(?:bn|en)\/u\/[^/]+\/?$/;
// The only cookies such a page may set: src/proxy.ts's, which proxyCookies() recreates on a hit.
const PROXY_COOKIE = /^(?:nd_locale|nd\.in)=/;
const SESSION_COOKIES = ["nd.session_token", "__Secure-nd.session_token"]; // lib/auth/cookies.ts
const HINT = "nd.in";
const LOCALE = "nd_locale"; // lib/i18n/config.ts

function readCookies(req) {
  const out = {};
  for (const part of (req.headers.get("cookie") || "").split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i)] = part.slice(i + 1);
  }
  return out;
}

/** The cookies src/proxy.ts would have set (it doesn't run on a cache hit). */
function proxyCookies(req, url) {
  const c = readCookies(req);
  const lang = url.pathname.split("/")[1];
  const out = [];
  if ((lang === "bn" || lang === "en") && c[LOCALE] !== lang) out.push(`${LOCALE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`);
  const signedIn = SESSION_COOKIES.some((n) => c[n]);
  if (signedIn && !c[HINT]) out.push(`${HINT}=1; Path=/; Max-Age=2592000; SameSite=Lax`);
  if (!signedIn && c[HINT]) out.push(`${HINT}=; Path=/; Max-Age=0; SameSite=Lax`);
  return out;
}

async function edgeFetch(request, env, ctx) {
  const url = new URL(request.url);
  const h = request.headers;
  const eligible =
    request.method === "GET" &&
    typeof caches !== "undefined" &&
    (h.get("accept") || "").includes("text/html") &&
    !h.get("rsc") &&
    !h.get("next-router-prefetch") &&
    !h.get("next-action") &&
    !url.searchParams.has("_rsc") &&
    !NO_EDGE.test(url.pathname) &&
    /^\/(?:bn|en)(?:\/|$)/.test(url.pathname);
  if (!eligible) return handler.fetch(request, env, ctx);
  const shared = SHARED_EDGE.test(url.pathname);
  const anonOnly = ANON_EDGE.test(url.pathname);
  if (anonOnly) {
    const c = readCookies(request);
    if (SESSION_COOKIES.some((n) => c[n])) return handler.fetch(request, env, ctx);
  }

  const version = env.CF_VERSION_METADATA?.id ?? "local";
  const keyUrl = new URL(url);
  keyUrl.searchParams.set("__edge", version);
  const key = new Request(keyUrl.toString(), { method: "GET" });
  const cache = caches.default;

  const hit = await cache.match(key).catch(() => undefined);
  if (hit) {
    const res = new Response(hit.body, hit);
    res.headers.set("x-edge-cache", "HIT");
    res.headers.set("cache-control", "public, max-age=0, must-revalidate");
    for (const c of proxyCookies(request, url)) res.headers.append("set-cookie", c);
    return res;
  }

  const res = await handler.fetch(request, env, ctx);
  const cc = res.headers.get("cache-control") || "";
  const html = res.status === 200 && (res.headers.get("content-type") || "").includes("text/html");
  const isr = /s-maxage=\d+/.test(cc) && !/private|no-store|no-cache/.test(cc);
  const onlyProxyCookies = () => (res.headers.getSetCookie?.() ?? []).every((c) => PROXY_COOKIE.test(c));
  const storable = html && (isr || ((shared || anonOnly) && onlyProxyCookies()));
  if (!storable) return res;
  // The copy we keep must not carry cookies meant for this visitor.
  const copy = new Response(res.clone().body, res);
  copy.headers.delete("set-cookie");
  copy.headers.set("cache-control", `public, s-maxage=${EDGE_TTL}`);
  ctx.waitUntil(cache.put(key, copy).catch(() => {}));
  const out = new Response(res.body, res);
  out.headers.set("x-edge-cache", "MISS");
  return out;
}

const AUTOPILOT_CRON = "*/10 * * * *"; // wrangler.jsonc triggers

function internal(env, ctx, path, body) {
  const url = new URL(path, env.NEXT_PUBLIC_SITE_URL || "https://nirdeshona.com");
  const req = new Request(url, {
    method: "POST",
    headers: { authorization: `Bearer ${env.INTERNAL_SECRET ?? ""}`, "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  return handler.fetch(req, env, ctx);
}

export default {
  fetch: edgeFetch,

  async queue(batch, env, ctx) {
    // Submitted exam attempts: the whole batch goes to Postgres in one call; only failures retry.
    if (batch.queue === "nirdeshona-submit") {
      const ids = [...new Set(batch.messages.map((m) => m.body?.attemptId).filter(Boolean))];
      let failed = ids;
      try {
        const res = await internal(env, ctx, "/api/internal/finalize", { attemptIds: ids });
        if (res.ok) failed = (await res.json()).failed ?? [];
        else console.log(`${batch.queue}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      } catch (err) {
        console.log(`${batch.queue}: ${err}`);
      }
      for (const msg of batch.messages) {
        if (failed.includes(msg.body?.attemptId)) msg.retry({ delaySeconds: Math.min(10 * 2 ** (msg.attempts - 1), 600) });
        else msg.ack();
      }
      return;
    }
    // Each message is handled on its own so one failure only retries that message.
    const path =
      batch.queue === "nirdeshona-grading" ? "/api/internal/grade" : batch.queue === "nirdeshona-email" ? "/api/internal/email" : null;
    if (!path) {
      batch.ackAll();
      return;
    }
    for (const msg of batch.messages) {
      try {
        const res = await internal(env, ctx, path, msg.body);
        if (res.ok) msg.ack();
        else {
          console.log(`${batch.queue}: ${res.status} ${(await res.text()).slice(0, 200)}`);
          // Back off: 30s, 60s, 120s ...
          msg.retry({ delaySeconds: Math.min(30 * 2 ** (msg.attempts - 1), 900) });
        }
      } catch (err) {
        console.log(`${batch.queue}: ${err}`);
        msg.retry({ delaySeconds: 60 });
      }
    }
  },

  async scheduled(event, env, ctx) {
    // Every 10 minutes: the database autopilot (reads vendor APIs only, never wakes the database).
    const path = event.cron === AUTOPILOT_CRON ? "/api/internal/autopilot" : "/api/internal/cron";
    ctx.waitUntil(
      internal(env, ctx, path, { cron: event.cron }).then(async (res) => {
        console.log(`cron ${event.cron}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      }),
    );
  },
};

// @ts-ignore
export * from "./worker.js";
