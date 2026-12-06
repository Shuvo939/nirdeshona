// Worker entry: the OpenNext handler plus Queue consumers and cron.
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
  fetch: handler.fetch,

  // Each message is handled on its own so one failure only retries that message.
  async queue(batch, env, ctx) {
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
    ctx.waitUntil(
      internal(env, ctx, "/api/internal/cron", { cron: event.cron }).then(async (res) => {
        console.log(`cron ${event.cron}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      }),
    );
  },
};

// @ts-ignore
export * from "./worker.js";
