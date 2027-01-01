// Worker entry: the OpenNext handler plus Durable Objects, Queue consumers and cron.
// Copied into .open-next/ by `npm run cf:build`.
// All real work happens in Next.js route handlers under /api/internal/*,
// called in-process (no network hop) and protected by INTERNAL_SECRET.
// @ts-ignore — generated at build time
import handler from "./worker.js";
import { onSharedHost, shareCookies, shareSetCookie } from "./shared-cookies.mjs";
import { blogRoute } from "./blog-host.mjs";
import { isKitPage, laterPage } from "./kit-pages.mjs";
import { isOwnVisit } from "./own-visit.mjs";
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
    this.sql.exec("create table if not exists notes (id integer primary key autoincrement, v text not null)");
  }

  /** true = a new view (first from this visitor today). */
  hit(day, type, id, visitor) {
    const res = this.sql.exec("insert or ignore into hits (day, type, id, visitor) values (?, ?, ?, ?)", day, type, id, visitor);
    if (!res.rowsWritten) return false;
    this.sql.exec("insert into pending (type, id, n) values (?, ?, 1) on conflict (type, id) do update set n = n + 1", type, id);
    return true;
  }

  /** Plain counts with no once-a-day rule (ad impressions and clicks: lib/ads). */
  add(type, id, n) {
    this.sql.exec("insert into pending (type, id, n) values (?, ?, ?) on conflict (type, id) do update set n = n + excluded.n", type, id, n);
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

  /** What Disha said in readers' browsers (src/lib/help/seen.ts): kept as it came, until the 3-hourly run writes it. */
  keepNotes(list) {
    // A flood is dropped here instead of filling the database later.
    if (this.sql.exec("select count(*) as n from notes").one().n > 50_000) return false;
    for (const v of list) this.sql.exec("insert into notes (v) values (?)", v);
    return true;
  }

  /** The oldest of them, and up to which one: forgotten only when they are written (dropNotes). */
  readNotes(limit) {
    const rows = this.sql.exec("select id, v from notes order by id limit ?", limit).toArray();
    return { upTo: rows.length ? rows[rows.length - 1].id : 0, list: rows.map((r) => r.v) };
  }

  dropNotes(upTo) {
    this.sql.exec("delete from notes where id <= ?", upTo);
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

  /** Store a value only if the key is empty; returns what is stored (used for the push key pair). */
  putIfAbsent(key, value) {
    const row = this.sql.exec("select value from kv where key = ?", key).toArray()[0];
    if (row) return JSON.parse(row.value);
    this.sql.exec("insert into kv (key, value) values (?, ?)", key, JSON.stringify(value));
    return value;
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

/*
 * Read-mostly counters kept next to the data they describe, so busy pages don't wake Postgres.
 * Postgres stays the source of truth: each object is filled ("seeded") from it once, then kept up
 * to date by the code that writes to Postgres, and forgets itself after a while (SEED_TTL) so a
 * missed update can't stay wrong for long. See src/lib/counters/*.ts.
 */
const SEED_TTL_MS = 6 * 3_600_000;

class Seeded extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("create table if not exists meta (key text primary key, value text)");
  }
  meta(key) {
    return this.sql.exec("select value from meta where key = ?", key).toArray()[0]?.value ?? null;
  }
  setMeta(key, value) {
    this.sql.exec("insert into meta (key, value) values (?, ?) on conflict (key) do update set value = excluded.value", key, value == null ? null : String(value));
  }
  isSeeded(ttl = SEED_TTL_MS) {
    const at = Number(this.meta("seededAt") || 0);
    return at > 0 && Date.now() - at < ttl;
  }
  markSeeded() {
    this.setMeta("seededAt", Date.now());
  }
  /** Forget everything: the next reader seeds again from Postgres. */
  reset() {
    this.setMeta("seededAt", 0);
    return true;
  }
}

/**
 * One per user: unread notifications, unread conversations, the first-run flag (for /api/me) and
 * the user's live connections. Every open tab holds one hibernating WebSocket here (see /api/live
 * below): an idle socket costs nothing, and the object only wakes when something is delivered.
 */
export class UserState extends Seeded {
  constructor(ctx, env) {
    super(ctx, env);
    // Keep-alive pings are answered without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  get() {
    const dm = this.meta("dm");
    if (!this.isSeeded() || dm == null) return { seeded: false };
    return { seeded: true, unread: Number(this.meta("unread") || 0), dm: Number(dm || 0), onboarded: this.meta("onboarded") === "1" };
  }
  seed(unread, onboarded, dm) {
    this.setMeta("unread", Math.max(0, Number(unread) || 0));
    this.setMeta("dm", Math.max(0, Number(dm) || 0));
    this.setMeta("onboarded", onboarded ? "1" : "0");
    this.markSeeded();
    return true;
  }
  /** Send one event to every open tab; returns how many tabs got it. */
  broadcast(event) {
    const sockets = this.ctx.getWebSockets();
    const text = JSON.stringify(event);
    let n = 0;
    for (const ws of sockets) {
      try {
        ws.send(text);
        n++;
      } catch {
        /* closing */
      }
    }
    return n;
  }
  bump(key, delta) {
    if (!this.isSeeded() || this.meta(key) == null) return null;
    const n = Math.max(0, Number(this.meta(key) || 0) + Number(delta || 0));
    this.setMeta(key, n);
    return n;
  }
  /** +/- unread notifications; open tabs hear about it (with the note, for a desktop notification). Returns the tab count. */
  addUnread(delta, note) {
    const n = this.bump("unread", delta);
    return this.broadcast({ t: "unread", n, d: Number(delta || 0), note: note ?? null });
  }
  setUnread(n) {
    if (this.isSeeded()) this.setMeta("unread", Math.max(0, Number(n) || 0));
    this.broadcast({ t: "unread", n: Math.max(0, Number(n) || 0), d: 0 });
    return true;
  }
  /** Deliver a live event (a message, a read mark, typing) and change the unread-conversation count. Returns the tab count. */
  deliver(event, dmDelta) {
    const d = Number(dmDelta || 0);
    const dm = d ? this.bump("dm", d) : null;
    return this.broadcast(d ? { ...event, dm, dd: d } : event);
  }
  setOnboarded() {
    if (this.isSeeded()) this.setMeta("onboarded", "1");
    return true;
  }
  online() {
    return this.ctx.getWebSockets().length;
  }

  /** WebSocket upgrade, already authenticated by the Worker (x-uid). */
  async fetch(request) {
    const uid = request.headers.get("x-uid");
    if (request.headers.get("upgrade") !== "websocket" || !uid) return new Response("expected websocket", { status: 426 });
    // A runaway client can't pile up sockets: keep the newest 8.
    const open = this.ctx.getWebSockets();
    for (const old of open.slice(0, Math.max(0, open.length - 7))) old.close(4000, "too many");
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ uid, typedAt: 0 });
    return new Response(null, { status: 101, webSocket: client });
  }
  /** From the browser: only "typing" (forwarded to the other person's object, at most every 2 s). */
  async webSocketMessage(ws, message) {
    if (typeof message !== "string" || message.length > 300) return;
    let m;
    try {
      m = JSON.parse(message);
    } catch {
      return;
    }
    if (m?.t !== "typing" || typeof m.c !== "string" || typeof m.to !== "string" || m.to.length > 80) return;
    const a = ws.deserializeAttachment() || {};
    if (!a.uid || a.uid === m.to || Date.now() - (a.typedAt || 0) < 2000) return;
    ws.serializeAttachment({ ...a, typedAt: Date.now() });
    const ns = this.env.USER_STATE;
    await ns.get(ns.idFromName(m.to)).deliver({ t: "typing", c: m.c.slice(0, 40), from: a.uid }, 0);
  }
  async webSocketClose(ws, code) {
    try {
      ws.close(code === 1005 ? 1000 : code, "bye");
    } catch {
      /* already closed */
    }
  }
  async webSocketError(ws) {
    try {
      ws.close(1011, "error");
    } catch {
      /* already closed */
    }
  }
}

/** One per post (its thread id, shared by the Bangla and English versions): reactions, saves, comment count. */
export class PostStats extends Seeded {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec("create table if not exists reactions (user text primary key, kind text not null)");
    this.sql.exec("create table if not exists saves (article text not null, user text not null, primary key (article, user))");
  }
  summary(userId, articleId) {
    if (!this.isSeeded()) return { seeded: false };
    const counts = {};
    for (const r of this.sql.exec("select kind, count(*) as n from reactions group by kind").toArray()) counts[r.kind] = Number(r.n);
    const mine = userId ? (this.sql.exec("select kind from reactions where user = ?", userId).toArray()[0]?.kind ?? null) : null;
    const saved = userId && articleId ? this.sql.exec("select 1 from saves where article = ? and user = ?", articleId, userId).toArray().length > 0 : false;
    return { seeded: true, counts, mine, saved, comments: Number(this.meta("comments") || 0) };
  }
  seed(reactions, saves, comments) {
    this.sql.exec("delete from reactions");
    this.sql.exec("delete from saves");
    for (const r of reactions) this.sql.exec("insert or replace into reactions (user, kind) values (?, ?)", r.user, r.kind);
    for (const s of saves) this.sql.exec("insert or ignore into saves (article, user) values (?, ?)", s.article, s.user);
    this.setMeta("comments", Math.max(0, Number(comments) || 0));
    this.markSeeded();
    return true;
  }
  react(userId, kind) {
    if (!this.isSeeded()) return false;
    if (kind) this.sql.exec("insert into reactions (user, kind) values (?, ?) on conflict (user) do update set kind = excluded.kind", userId, kind);
    else this.sql.exec("delete from reactions where user = ?", userId);
    return true;
  }
  save(articleId, userId, saved) {
    if (!this.isSeeded()) return false;
    if (saved) this.sql.exec("insert or ignore into saves (article, user) values (?, ?)", articleId, userId);
    else this.sql.exec("delete from saves where article = ? and user = ?", articleId, userId);
    return true;
  }
  setComments(n) {
    if (!this.isSeeded()) return false;
    this.setMeta("comments", Math.max(0, Number(n) || 0));
    return true;
  }
}

/**
 * One per exam: each student's best graded attempt (for the leaderboard and "your rank"), and
 * live counters (attempts started and submitted). Seeded from Postgres; finalize and re-grading
 * push every new result here.
 */
export class ExamBoard extends Seeded {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql.exec(
      "create table if not exists best (user text primary key, attempt text not null, name text not null, image text, score real not null, max real not null, time_ms integer not null)",
    );
    this.sql.exec("create index if not exists best_order on best (score desc, time_ms asc)");
  }
  status() {
    return { seeded: this.isSeeded(12 * 3_600_000), seeding: Date.now() - Number(this.meta("seedClaim") || 0) < 30_000 };
  }
  /** The first caller seeds; others use Postgres meanwhile (stops a crowd from all seeding at once). */
  claimSeed() {
    const s = this.status();
    if (s.seeded || s.seeding) return false;
    this.setMeta("seedClaim", Date.now());
    return true;
  }
  seed(rows) {
    this.sql.exec("delete from best");
    for (const r of rows) this.put(r);
    this.setMeta("seedClaim", 0);
    this.markSeeded();
    return true;
  }
  put(r) {
    this.sql.exec(
      "insert into best (user, attempt, name, image, score, max, time_ms) values (?, ?, ?, ?, ?, ?, ?) on conflict (user) do update set attempt = excluded.attempt, name = excluded.name, image = excluded.image, score = excluded.score, max = excluded.max, time_ms = excluded.time_ms",
      r.user,
      r.attempt,
      r.name,
      r.image ?? null,
      Number(r.score),
      Number(r.max),
      Math.max(0, Math.round(Number(r.time_ms) || 0)),
    );
  }
  /** New or changed results. A lower score for the attempt that was someone's best means re-seeding. */
  record(rows) {
    if (!this.isSeeded(12 * 3_600_000)) return false;
    for (const r of rows) {
      const cur = this.sql.exec("select attempt, score, time_ms from best where user = ?", r.user).toArray()[0];
      const better = !cur || r.score > cur.score || (r.score === cur.score && r.time_ms < cur.time_ms);
      if (cur && cur.attempt === r.attempt && !better && (r.score !== cur.score || r.time_ms !== cur.time_ms)) {
        this.reset();
        return false;
      }
      if (better || (cur && cur.attempt === r.attempt)) this.put(r);
    }
    return true;
  }
  top(limit) {
    if (!this.isSeeded(12 * 3_600_000)) return null;
    return this.sql
      .exec("select user, attempt, name, image, score, max, time_ms from best order by score desc, time_ms asc limit ?", Math.min(100, limit || 10))
      .toArray();
  }
  rank(userId, score, timeMs) {
    if (!this.isSeeded(12 * 3_600_000)) return null;
    const r = this.sql
      .exec(
        "select count(*) filter (where score > ? or (score = ? and time_ms < ?)) as better, count(*) as others from best where user <> ?",
        score,
        score,
        timeMs,
        userId,
      )
      .toArray()[0];
    return { better: Number(r?.better ?? 0), others: Number(r?.others ?? 0) };
  }
  started() {
    this.setMeta("started", Number(this.meta("started") || 0) + 1);
    return true;
  }
  submitted(n) {
    this.setMeta("submitted", Number(this.meta("submitted") || 0) + (Number(n) || 1));
    return true;
  }
  live() {
    const started = Number(this.meta("started") || 0);
    const submitted = Number(this.meta("submitted") || 0);
    return { started, submitted, active: Math.max(0, started - submitted), ranked: this.isSeeded(12 * 3_600_000) ? Number(this.sql.exec("select count(*) as n from best").toArray()[0]?.n ?? 0) : null };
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
    // A half-written init (before the Dec 2026 fix an undefined field made it throw part way, leaving
    // no status, so every save answered "closed"): treat as not initialised, so init() runs again
    // from Postgres on the next call (lib/exam/live.ts → hydrate).
    if (m.status === undefined) return null;
    m.qset = new Set(m.questions);
    m.lockset = new Set(m.locked ?? []);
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
    // All or nothing: a failure part way must not leave meta without a status.
    this.ctx.storage.transactionSync(() => {
      for (const [k, v] of Object.entries({ ...meta, status: "open", sends: 0 })) {
        // Optional fields (e.g. locked when answers don't lock) are left out: SQLite can't bind undefined.
        if (v !== undefined) this.put(k, v);
      }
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
    });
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
      // Locked exams (BCS): an answer, once given, can't be changed or cleared.
      const locked = m.lockset.has(p.questionId) && old?.response != null;
      const response = p.response !== undefined && !locked ? (p.response === null ? null : JSON.stringify(p.response)) : (old?.response ?? null);
      const time = Math.max(old?.time_ms ?? 0, typeof p.timeSpentMs === "number" ? Math.min(Math.round(p.timeSpentMs), cap) : 0);
      const flagged = typeof p.flagged === "boolean" ? (p.flagged ? 1 : 0) : (old?.flagged ?? 0);
      const savedAt = p.response !== undefined && !locked ? now : (old?.saved_at ?? null);
      // Nothing changed (a resend after a lost reply, or only a smaller time): no write at all.
      if (old && old.response === response && old.time_ms === time && old.flagged === flagged) continue;
      // An upsert updates the row in place: one row written (billed), where "insert or replace"
      // deletes and re-inserts it.
      this.sql.exec(
        "insert into answers (qid, response, time_ms, flagged, saved_at) values (?, ?, ?, ?, ?) " +
          "on conflict (qid) do update set response = excluded.response, time_ms = excluded.time_ms, flagged = excluded.flagged, saved_at = excluded.saved_at",
        p.questionId,
        response,
        time,
        flagged,
        savedAt,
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
// Stale-while-revalidate: a copy older than EDGE_TTL is still served (instantly) for up to EDGE_STALE
// while one fresh render replaces it in the background — so at low traffic, when the same page is
// rarely asked for twice within EDGE_TTL, visitors still skip the (often cold) render. An edit reaches
// visitors after EDGE_TTL plus, at most, the one visit that triggers the refresh.
const EDGE_TTL = 180;
const EDGE_STALE = 6 * 3600;
const STORED_AT = "x-edge-at";
const refreshing = new Set(); // keys being re-rendered in this isolate (one refresh at a time per key)
const NO_EDGE = /^\/(?:api|_next|__)|^\/(?:bn|en)\/(?:admin|dashboard|account|login|signup|forgot-password|reset-password|verify-login|welcome|search)(?:\/|$)|\/(?:attempt|learn|quiz|certificates)(?:\/|$)/;
// Dynamic pages (they read searchParams, so Next sends no-store) whose HTML is still the same for
// every visitor: the exams and courses lists. Anything about the viewer loads in the browser.
const SHARED_EDGE = /^\/(?:bn|en)\/(?:exams|courses)\/?$/;
// Pages cached and served for anonymous visitors only: public profiles differ for signed-in
// viewers (report button, own profile, staff view of a banned account), and the home page is each
// member's own (src/proxy.ts rewrites it to /<lang>/me when there is a session).
// Also pages that read the session on the server but are the same for everyone signed out: a
// course page, the community question list and a question, and the circulars (none sets cookies or
// shows a form with a captcha; the storable check below refuses any other cookie anyway).
const ANON_EDGE = /^\/(?:bn|en)(?:(?:\/u\/[^/]+)?|\/courses\/[^/]+|\/community|\/blog|\/community\/questions(?:\/[0-9a-f-]{36})?|\/circulars(?:\/[^/]+)?)\/?$/;
// The only cookies such a page may set: src/proxy.ts's, which proxyCookies() recreates on a hit.
const PROXY_COOKIE = /^(?:nd_locale|nd\.in)=/;
const SESSION_COOKIES = ["nd.session_token", "__Secure-nd.session_token"]; // lib/auth/cookies.ts
const HINT = "nd.in";
const EXAM_PICK = "nd.exlvl"; // lib/exam/pick.ts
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

// A page navigation: browsers send text/html; crawlers and link previews often send */* or nothing.
// (Next's own client navigations carry an rsc header and are excluded separately.)
const acceptsHtml = (accept) => !accept || accept.includes("text/html") || accept.includes("*/*");

async function edgeServe(request, env, ctx) {
  const url = new URL(request.url);
  const h = request.headers;
  const eligible =
    request.method === "GET" &&
    typeof caches !== "undefined" &&
    acceptsHtml(h.get("accept")) &&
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
  // A member with a remembered class: src/proxy.ts sends a bare /exams to their level, so skip the copy.
  if (shared && !url.search && /\/exams\/?$/.test(url.pathname)) {
    const c = readCookies(request);
    if (c[EXAM_PICK] && SESSION_COOKIES.some((n) => c[n])) return handler.fetch(request, env, ctx);
  }

  const version = env.CF_VERSION_METADATA?.id ?? "local";
  const keyUrl = new URL(url);
  keyUrl.searchParams.set("__edge", version);
  const key = new Request(keyUrl.toString(), { method: "GET" });
  const cache = caches.default;

  const kitPage = isKitPage(url.pathname);
  const hit = await cache.match(key).catch(() => undefined);
  const age = hit ? (Date.now() - Number(hit.headers.get(STORED_AT) || 0)) / 1000 : 0;
  if (hit && !(kitPage && age > EDGE_TTL)) {
    const stale = age > EDGE_TTL;
    if (stale && !refreshing.has(key.url)) {
      refreshing.add(key.url);
      ctx.waitUntil(
        handler
          .fetch(new Request(request.url, { method: "GET", headers: request.headers }), env, ctx)
          // Gone or no longer cacheable (unpublished, deleted, now sets cookies): drop the old copy. An error says nothing about the page: keep it.
          .then((fresh) => fresh.status >= 500 || store(fresh) || cache.delete(key))
          .catch(() => {})
          .finally(() => refreshing.delete(key.url)),
      );
    }
    const res = new Response(hit.body, hit);
    res.headers.delete(STORED_AT);
    res.headers.set("x-edge-cache", stale ? "STALE" : "HIT");
    res.headers.set("cache-control", "public, max-age=0, must-revalidate");
    for (const c of proxyCookies(request, url)) res.headers.append("set-cookie", c);
    return res;
  }

  /** Keeps a copy of a storable page; true when it was stored. */
  function store(res) {
    const cc = res.headers.get("cache-control") || "";
    const html = res.status === 200 && (res.headers.get("content-type") || "").includes("text/html");
    const isr = /s-maxage=\d+/.test(cc) && !/private|no-store|no-cache/.test(cc);
    const onlyProxyCookies = () => (res.headers.getSetCookie?.() ?? []).every((c) => PROXY_COOKIE.test(c));
    if (!(html && (isr || ((shared || anonOnly) && onlyProxyCookies())))) return false;
    // The copy we keep must not carry cookies meant for this visitor.
    const copy = new Response(res.clone().body, res);
    copy.headers.delete("set-cookie");
    copy.headers.set("cache-control", `public, s-maxage=${EDGE_TTL + EDGE_STALE}`);
    copy.headers.set(STORED_AT, String(Date.now()));
    ctx.waitUntil(cache.put(key, copy).catch(() => {}));
    return true;
  }

  const res = await handler.fetch(request, env, ctx);
  if (kitPage && res.status >= 500) return laterPage(url.pathname);
  if (!store(res)) return res;
  const out = new Response(res.body, res);
  out.headers.set("x-edge-cache", "MISS");
  return out;
}

/*
 * Request analytics (Workers Analytics Engine, dataset nirdeshona_events): one data point per page
 * or API request — path with ids replaced, kind, edge-cache result, status, wall time, country,
 * language and signed-in or not. No IP, user id or query string. Read on /admin/usage → Cloudflare.
 * Writing is fire-and-forget and never slows or breaks a request.
 */
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
function eventKind(request, url, env) {
  const p = url.pathname;
  if (p.startsWith("/api/internal") || p.startsWith("/_next") || p.startsWith("/cdn-cgi")) return null;
  // High-frequency background calls (live-exam autosaves, view pings, the header's /api/me):
  // their volume is already visible as Durable Object and Worker requests.
  // (Kept on the staging copy, where the load test compares them with what students saw.)
  if (env.STAGING !== "1" && /^\/api\/(?:attempts\/[^/]+\/(?:answer|event)|view|me)\/?$/.test(p)) return null;
  if (p.startsWith("/api/")) return "api";
  if (/\.[a-z0-9]{2,5}$/i.test(p)) return null;
  if (request.headers.get("rsc") || url.searchParams.has("_rsc")) return "nav";
  if (/^\/(?:bn|en)(?:\/|$)/.test(p)) return "page";
  return null;
}
function record(env, request, res, ms) {
  try {
    if (!env.ANALYTICS) return;
    const url = new URL(request.url);
    const kind = eventKind(request, url, env);
    if (!kind) return;
    const path = url.pathname.replace(UUID, ":id").replace(/\/\d+(?=\/|$)/g, "/:n").slice(0, 120);
    const c = readCookies(request);
    env.ANALYTICS.writeDataPoint({
      indexes: [kind],
      blobs: [
        path,
        kind,
        res.headers.get("x-edge-cache") || "NONE",
        request.cf?.country || "XX",
        path.startsWith("/en") ? "en" : path.startsWith("/bn") ? "bn" : "-",
        SESSION_COOKIES.some((n) => c[n]) ? "in" : "out",
        request.method,
      ],
      doubles: [res.status, ms],
    });
  } catch {
    /* analytics must never break a request */
  }
}

/*
 * Live connection (messages, typing, read marks, the bell): GET /api/live?t=<ticket> with a
 * WebSocket upgrade. The ticket comes from /api/me (lib/live/ticket.ts): "<exp>.<sig>.<userId>",
 * sig = HMAC-SHA256(AUTH_SECRET, "<exp>.<userId>"), valid for a few minutes. The socket is handed
 * to the user's UserState object, where it hibernates.
 */
const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function verifyTicket(ticket, secret) {
  const i = ticket.indexOf(".");
  const j = ticket.indexOf(".", i + 1);
  if (i < 1 || j < 0 || !secret) return null;
  const exp = ticket.slice(0, i);
  const sig = ticket.slice(i + 1, j);
  const uid = ticket.slice(j + 1);
  if (!uid || uid.length > 80 || !(Number(exp) > Date.now())) return null;
  const key = await crypto.subtle.importKey("raw", enc.encode(`live-ticket:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const want = b64url(await crypto.subtle.sign("HMAC", key, enc.encode(`${exp}.${uid}`)));
  if (want.length !== sig.length) return null;
  let diff = 0;
  for (let k = 0; k < want.length; k++) diff |= want.charCodeAt(k) ^ sig.charCodeAt(k);
  return diff === 0 ? uid : null;
}
async function live(request, env) {
  if (request.headers.get("upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== url.host) return new Response("forbidden", { status: 403 });
  const uid = await verifyTicket(url.searchParams.get("t") || "", env.AUTH_SECRET);
  if (!uid || !env.USER_STATE) return new Response("unauthorized", { status: 401 });
  const headers = new Headers(request.headers);
  headers.set("x-uid", uid);
  return env.USER_STATE.get(env.USER_STATE.idFromName(uid)).fetch(new Request("https://do/live", { headers }));
}

/* ------------------------------------------------------------------ site switch */

// Before launch the whole site can be closed so nothing wakes the database (Neon bills while it is
// awake). KV binding SITE, key "state" (JSON), set from /admin/site or .github/workflows/site.yml.
// Rules mirror src/lib/site/state.ts:
//   missing or {"mode":"open"}           open
//   {"mode":"closed"}                     closed: every page and API answers 503 from here
//   {"mode":"closed","until":"<ISO>"}    open until then, closed after (a timed opening)
//   allow: {roles:[…], users:[{id}]}      while closed, these accounts get in with the signed cookie
//                                         nd_site_pass (src/lib/site/pass.ts); super admins always do
//   bots: "same" | "allow" | "block"      "allow" (the default when unset): search engines and link-preview
//                                         bots (Facebook, WhatsApp, Telegram …) get in while closed, so the
//                                         site stays in Google and shared links still show a preview;
//                                         "block": crawlers are kept off the pages even while open
// While closed, the sign-in pages stay reachable so invited people can get their pass.
// Static files are served by the assets layer before the Worker, so the closed page can show the logo.
// Read at most every 30 s per isolate; on any error the site stays open.
const SITE_RECHECK_MS = 30_000;
let siteCache = { at: 0, state: null };
let passKey = null;

const SEARCH_BOTS = /googlebot|google-inspectiontool|bingbot|duckduckbot|yandexbot|baiduspider|applebot|slurp/i;
// Link previews for shared links (they read the page's title and image, nothing else).
const PREVIEW_BOTS = /facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|slackbot|discordbot|skypeuripreview/i;
const ANY_BOT = /bot\b|bot\/|crawler|spider|crawl|slurp|facebookexternalhit|meta-externalagent|bytespider|gptbot|claudebot|ccbot|semrush|ahrefs|petalbot|python-requests|curl\/|wget|go-http-client|headlesschrome/i;
const OWN_CLIENTS = /NirdeshonaSmoke|nirdeshona-loadtest/;
// Always turned away (any site mode): SEO and backlink crawlers, internet scanners and AI training
// crawlers. They bring no readers, and each visit to a page the edge doesn't hold can render it and
// wake the database. Search engines, link previews and AI *search* bots are not on this list.
const JUNK_BOTS = /seranking|mirendil|censys|semrush|ahrefs|mj12bot|dotbot|petalbot|blexbot|barkrowler|dataforseo|serpstat|megaindex|zoominfo|bytespider|gptbot|ccbot|claudebot|anthropic-ai|meta-externalagent|amazonbot|imagesiftbot|omgili|diffbot|cohere-ai|timpibot|velenpublicwebcrawler|expanse|internet-measurement|zgrab|masscan|nuclei/i;
// A page asked for with no browser name at all, or by a bare command-line tool, is a script.
const SCRIPT_UA = /^$|^curl\/|^wget\/|^python-requests|^go-http-client|^okhttp|^java\//i;

/** A request we answer with a tiny 403 at once, before any page is rendered. */
function junkVisit(request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (OWN_CLIENTS.test(ua)) return false;
  if (JUNK_BOTS.test(ua)) return true;
  const path = new URL(request.url).pathname;
  return !path.startsWith("/api/") && SCRIPT_UA.test(ua.trim());
}
const SIGN_IN = /^\/(bn|en)\/(login|verify-login|forgot-password|reset-password)\/?$|^\/api\/(auth\/|me$|captcha$|login-config$|site\/pass$)|^\/_next\//;

async function siteState(env) {
  const now = Date.now();
  if (now - siteCache.at >= SITE_RECHECK_MS) {
    let state = null;
    try {
      state = await env.SITE.get("state", { type: "json", cacheTtl: 60 });
    } catch {
      state = null;
    }
    siteCache = { at: now, state };
  }
  return siteCache.state;
}

/** The account in a valid nd_site_pass cookie, or null. */
async function passHolder(env, request) {
  const m = /(?:^|;\s*)nd_site_pass=([^;]+)/.exec(request.headers.get("cookie") ?? "");
  if (!m || !env.AUTH_SECRET) return null;
  const parts = m[1].split(".");
  if (parts.length !== 4) return null;
  const [id, role, exp, sig] = parts;
  if (!(Number(exp) * 1000 > Date.now())) return null;
  try {
    passKey ??= await crypto.subtle.importKey("raw", new TextEncoder().encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const want = b64url(await crypto.subtle.sign("HMAC", passKey, new TextEncoder().encode(`site-pass.${id}.${role}.${exp}`)));
    return want === sig ? { id, role } : null;
  } catch {
    return null;
  }
}

/** "open", "closed" or "bot-blocked" for this request; no request = the scheduled jobs. */
async function siteGate(env, request) {
  if (!env.SITE) return "open";
  const s = await siteState(env);
  if (!s) return "open";
  const url = request ? new URL(request.url) : null;
  const ua = request?.headers.get("user-agent") ?? "";
  const page = url && !url.pathname.startsWith("/api/");
  const open = s.mode !== "closed" || (typeof s.until === "string" && Date.parse(s.until) > Date.now());
  if (open) return page && s.bots === "block" && ANY_BOT.test(ua) && !OWN_CLIENTS.test(ua) ? "bot-blocked" : "open";
  if (!request) return "closed";
  if (SIGN_IN.test(url.pathname)) return "open";
  if (page && (s.bots ?? "allow") === "allow" && (SEARCH_BOTS.test(ua) || PREVIEW_BOTS.test(ua))) return "open";
  const who = await passHolder(env, request);
  if (who && (who.role === "super_admin" || s.allow?.roles?.includes(who.role) || s.allow?.users?.some((u) => u.id === who.id))) return "open";
  return "closed";
}

const CLOSED_TEXT = {
  bn: {
    title: "নির্দেশনা — সাময়িকভাবে বন্ধ",
    head: "সাময়িকভাবে বন্ধ আছে",
    body: "নির্দেশনা এখন চালু হওয়ার প্রস্তুতিতে আছে। কিছুক্ষণ পরে আবার আসুন — শিগগিরই পুরোপুরি চালু হবে।",
    invited: "আমন্ত্রণ আছে? সাইন ইন করুন",
    denied: "এই অ্যাকাউন্টটি এখন ঢোকার তালিকায় নেই।",
  },
  en: {
    title: "Nirdeshona — closed for now",
    head: "Closed for now",
    body: "Nirdeshona is getting ready to launch. Please come back a little later — it opens fully soon.",
    invited: "Invited? Sign in",
    denied: "This account isn't on the list to get in right now.",
  },
};

function closedResponse(request, gate = "closed") {
  const url = new URL(request.url);
  const headers = { "cache-control": "no-store", "retry-after": "3600" };
  if (gate === "bot-blocked") return new Response("Crawling is paused.", { status: 503, headers: { ...headers, "content-type": "text/plain" } });
  if (url.pathname.startsWith("/api/")) return Response.json({ error: "closed" }, { status: 503, headers });
  const lang = url.pathname.startsWith("/en") ? "en" : "bn";
  const t = CLOSED_TEXT[lang];
  const back = url.pathname === "/" ? `/${lang}` : url.pathname;
  const signIn = `/api/site/pass?next=${encodeURIComponent(back)}`;
  const denied = url.searchParams.get("site") === "denied" ? `<p class="note">${t.denied}</p>` : "";
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f4f4f5;color:#111;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}main{max-width:26rem;margin:1rem;padding:2.5rem 2rem;background:#fff;border-radius:1.5rem;box-shadow:0 1px 3px rgba(0,0,0,.08);text-align:center}img{height:44px}h1{font-size:1.5rem;margin:1.25rem 0 .5rem}p{color:#555;line-height:1.7;margin:0}a{display:inline-block;margin-top:1.5rem;color:#111;font-size:.9rem;font-weight:600;text-decoration:underline;text-underline-offset:3px}.note{margin-top:1rem;font-size:.9rem;color:#b91c1c}</style></head><body><main><img src="/brand/logo.png" alt="নির্দেশনা"><h1>${t.head}</h1><p>${t.body}</p>${denied}<a href="${signIn}">${t.invited}</a></main></body></html>`;
  return new Response(html, { status: 503, headers: { ...headers, "content-type": "text/html; charset=utf-8" } });
}

/*
 * The admin lives only at its own address (env.ADMIN_HOST, admin.nirdeshona.com), behind Cloudflare
 * Access. The same Worker serves it; the session cookie is per host, so signing in there is its own login.
 *   - On the admin host: "/" goes to /en/admin; only the admin, the sign-in pages, /api, /_next and
 *     files are served there; anything else goes back to the main site. Never indexed.
 *   - On the main site: /bn/admin and /en/admin always move to the admin host (no switch: decided).
 * Without ADMIN_HOST (local development) the admin stays at /bn/admin.
 */
const ADMIN_PATH = /^\/(bn|en)\/admin(\/|$)/;
const ADMIN_HOST_OK = /^\/(bn|en)\/(admin(\/|$)|login|verify-login|forgot-password|reset-password)|^\/api\/|^\/_next\/|\.(png|svg|ico|webmanifest|txt|js|css|woff2?)$/;

async function adminRouting(request, env) {
  const host = env.ADMIN_HOST;
  if (!host) return null;
  const u = new URL(request.url);
  if (u.hostname === host) {
    // Only the bare address opens the admin; "/bn" and "/en" are the main site's home ("View site").
    if (u.pathname === "/") return Response.redirect(new URL("/en/admin", u).toString(), 302);
    if (!ADMIN_HOST_OK.test(u.pathname)) {
      const main = new URL(u.pathname + u.search, env.NEXT_PUBLIC_SITE_URL || "https://nirdeshona.com");
      return Response.redirect(main.toString(), 302);
    }
    return "admin";
  }
  if (ADMIN_PATH.test(u.pathname) && !u.hostname.endsWith(".workers.dev") && u.hostname !== "localhost" && u.hostname !== "127.0.0.1") return Response.redirect(`https://${host}${u.pathname}${u.search}`, 302);
  return null;
}

/*
 * One sign-in for nirdeshona.com and its subdomains (src/lib/edge/shared-cookies.mjs): the site's
 * cookies get Domain=nirdeshona.com, and older host-only logins are moved over once. Only on the
 * real hosts; workers.dev and local development keep plain cookies.
 */
async function edgeFetch(request, env, ctx) {
  if (!onSharedHost(new URL(request.url).hostname)) return edgeFetchRouted(request, env, ctx);
  const shared = shareCookies(request.headers.get("cookie"));
  let req = request;
  if (shared.changed) {
    const h = new Headers(request.headers);
    h.set("cookie", shared.header);
    req = new Request(request, { headers: h });
  }
  const res = await edgeFetchRouted(req, env, ctx);
  if (res.status === 101 || res.webSocket) return res;
  const set = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
  const lines = set.map(shareSetCookie);
  if (!shared.fix.length && lines.every((l, i) => l === set[i])) return res;
  const out = new Response(res.body, res);
  out.headers.delete("set-cookie");
  // The move first: what the app sets in this same response (a sign-out, a new login) comes after and wins.
  for (const l of shared.fix) out.headers.append("set-cookie", l);
  for (const l of lines) out.headers.append("set-cookie", l);
  return out;
}

/*
 * blog.nirdeshona.com serves the app's /<lang>/blog pages without "/blog" (the rewrite is in
 * src/proxy.ts), and the main site's /<lang>/blog moves there (src/lib/edge/blog-host.mjs). Only with env.BLOG_HOST and on the real
 * hosts; workers.dev and local development keep /bn/blog as it is.
 */
function blogRouting(request, env) {
  if (!env.BLOG_HOST) return request;
  const u = new URL(request.url);
  if (u.hostname.endsWith(".workers.dev") || u.hostname === "localhost" || u.hostname === "127.0.0.1") return request;
  const r = blogRoute(u.hostname, u.pathname, u.search, {
    siteOrigin: env.NEXT_PUBLIC_SITE_URL || "https://nirdeshona.com",
    revalidate: request.headers.has("x-prerender-revalidate"),
  });
  // Blog addresses themselves pass on unchanged: src/proxy.ts rewrites them inside Next.js, so the
  // browser's address and the router agree.
  if (r?.redirect) return Response.redirect(r.redirect, r.permanent ? 301 : 302);
  return request;
}

async function edgeFetchRouted(request, env, ctx) {
  const blogged = blogRouting(request, env);
  if (blogged instanceof Response) return blogged;
  request = blogged;
  const routed = await adminRouting(request, env);
  if (routed instanceof Response) return routed;
  if (routed === "admin") {
    const res = await edgeFetchSite(request, env, ctx);
    const out = new Response(res.body, res);
    out.headers.set("x-robots-tag", "noindex, nofollow");
    return out;
  }
  return edgeFetchSite(request, env, ctx);
}

/*
 * Real-user speed (src/components/analytics/web-vitals.tsx → sendBeacon): one Analytics Engine
 * point per metric, answered here without Next.js. Same-origin only, small bodies, known metric
 * names and sane values; anything else is dropped (204 either way, so a page never retries).
 * Data point: indexes ["vital"], blobs [path, "vital", metric, rating, connection, device, country,
 * language, navigation type], doubles [200, value]. Read on /admin/usage (lib/admin/usage.ts → webVitals).
 */
const VITALS = { LCP: 120_000, INP: 60_000, CLS: 100, FCP: 120_000, TTFB: 120_000 };
const VITAL_RATING = /^(good|needs-improvement|poor)$/;
async function vitals(request, env) {
  const none = new Response(null, { status: 204 });
  try {
    if (request.method !== "POST" || !env.ANALYTICS) return none;
    const origin = request.headers.get("origin");
    const site = request.headers.get("sec-fetch-site");
    if ((origin && new URL(origin).host !== new URL(request.url).host) || (site && site !== "same-origin")) return none;
    const text = await request.text();
    if (text.length > 2000) return none;
    const b = JSON.parse(text);
    const path = typeof b.p === "string" && /^\/(?:bn|en)(?:\/|$)/.test(b.p) ? b.p.slice(0, 120) : null;
    if (!path || !Array.isArray(b.m)) return none;
    const conn = /^(slow-2g|2g|3g|4g)$/.test(b.c) ? b.c : "-";
    const device = b.d === "phone" ? "phone" : "desktop";
    const lang = path.startsWith("/en") ? "en" : "bn";
    for (const m of b.m.slice(0, 8)) {
      const [name, value, rating, nav] = Array.isArray(m) ? m : [];
      const max = VITALS[name];
      if (!max || typeof value !== "number" || !(value >= 0 && value <= max) || !VITAL_RATING.test(rating)) continue;
      env.ANALYTICS.writeDataPoint({
        indexes: ["vital"],
        blobs: [path, "vital", name, rating, conn, device, request.cf?.country || "XX", lang, typeof nav === "string" ? nav.slice(0, 20) : ""],
        doubles: [200, value],
      });
    }
  } catch {
    /* measurement must never cost the visitor anything */
  }
  return none;
}

/*
 * The public files Disha answers from in the reader's browser (src/lib/help/shards.ts): from Cloudflare's cache,
 * else from the bucket. Neither Next.js nor the database runs. A file's name changes with its content; the list
 * of files (list-bn.json) is at most a minute old. null: no such bucket or file here, Next.js answers.
 */
const DISHA_FILE = /^\/api\/disha\/((?:list-(?:bn|en)|[A-Za-z0-9_-]{22})\.json)$/;
async function dishaFile(request, env, ctx, name) {
  if (request.method !== "GET" || !env.MEDIA_BUCKET || typeof caches === "undefined") return null;
  const key = new Request(new URL(`/api/disha/${name}`, request.url).toString(), { method: "GET" });
  const hit = await caches.default.match(key).catch(() => undefined);
  if (hit) return hit;
  const obj = await env.MEDIA_BUCKET.get(`disha/${name}`).catch(() => null);
  if (!obj) return null;
  const res = new Response(await obj.text(), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": name.startsWith("list-") ? "public, max-age=60" : "public, max-age=604800, immutable", "x-content-type-options": "nosniff", "x-robots-tag": "noindex" },
  });
  ctx.waitUntil(caches.default.put(key, res.clone()).catch(() => {}));
  return res;
}

async function edgeFetchSite(request, env, ctx) {
  const own = isOwnVisit(request.headers);
  if (!own) {
    if (junkVisit(request)) return new Response("Forbidden", { status: 403, headers: { "content-type": "text/plain", "cache-control": "public, max-age=3600" } });
    const gate = await siteGate(env, request);
    if (gate !== "open") return closedResponse(request, gate);
  }
  if (request.url.includes("/api/vitals") && new URL(request.url).pathname === "/api/vitals") return vitals(request, env);
  if (request.url.includes("/api/live") && new URL(request.url).pathname === "/api/live") return live(request, env);
  if (request.url.includes("/api/disha/")) {
    const file = DISHA_FILE.exec(new URL(request.url).pathname);
    const res = file && (await dishaFile(request, env, ctx, file[1]));
    if (res) return res;
  }
  const started = Date.now();
  const res = await edgeServe(request, env, ctx);
  record(env, request, res, Date.now() - started);
  return res;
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
    // Matched by suffix so a copy with its own queue names (the staging load test) works the same.
    const kind = batch.queue.replace(/^.*-/, "");
    if (kind === "submit") {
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
    // Content changed: however many messages, one matching run (lib/registry).
    if (kind === "disha") {
      const res = await internal(env, ctx, "/api/internal/disha", {}).catch((err) => console.log(`${batch.queue}: ${err}`));
      if (res?.ok) batch.ackAll();
      else batch.retryAll({ delaySeconds: 60 });
      return;
    }
    // Each message is handled on its own so one failure only retries that message.
    const path =
      kind === "grading" ? "/api/internal/grade" : kind === "email" ? "/api/internal/email" : kind === "translate" ? "/api/internal/translate" : kind === "qgen" ? "/api/internal/qgen" : null;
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
    // A closed site skips the 3-hourly maintenance run (it wakes the database); the autopilot doesn't.
    if (path === "/api/internal/cron" && (await siteGate(env)) !== "open") {
      console.log(`cron ${event.cron}: skipped, site closed`);
      return;
    }
    ctx.waitUntil(
      internal(env, ctx, path, { cron: event.cron }).then(async (res) => {
        console.log(`cron ${event.cron}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      }),
    );
  },
};

// @ts-ignore
export * from "./worker.js";
