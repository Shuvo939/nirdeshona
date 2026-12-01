// Worker entry: the OpenNext handler plus Queue consumers and cron.
// Copied into .open-next/ by `npm run cf:build`.
// All real work happens in Next.js route handlers under /api/internal/*,
// called in-process (no network hop) and protected by INTERNAL_SECRET.
// @ts-ignore — generated at build time
import handler from "./worker.js";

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
