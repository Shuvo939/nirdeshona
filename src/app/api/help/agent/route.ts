import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";

import { personOf } from "@/lib/ai/free-use";
import type { RunStep } from "@/lib/ai/run";
import { ALLOWS } from "@/lib/credits/rules";
import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { dishaReply } from "@/lib/help/disha";
import { ADDRESSES, FIRSTS, LENGTHS } from "@/lib/help/style";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { CODE_MAX, MODES, PHOTO_MAX, QUESTION_MAX } from "@/lib/ict/tutor-rules";

const Body = z.object({
  message: z.string().trim().max(QUESTION_MAX).default(""),
  locale: z.enum(["bn", "en"]),
  history: z
    .array(z.object({ role: z.enum(["user", "agent"]), text: z.string().max(6000), sig: z.string().max(40).optional() }))
    .max(12)
    .default([]),
  /** The page the reader is on, so "this lesson" means something. */
  path: z.string().max(400).optional(),
  /** Only when they chose it themselves; otherwise it is understood here (lib/help/intent.ts). */
  mode: z.enum(MODES).optional(),
  /** The last question was being worked through with hints. */
  hinting: z.boolean().optional(),
  lesson: z.string().regex(/^ch[1-6]\/[a-z0-9-]{2,60}$/).optional(),
  code: z.string().max(CODE_MAX).optional(),
  codeLang: z.enum(["c", "python", "web", "sql"]).optional(),
  output: z.string().max(4000).optional(),
  // A JPEG made by the browser (lib/browser/photo); read once by the AI, never stored.
  /** There is a photo; it follows once the price is agreed. */
  pictured: z.boolean().optional(),
  /** The price they agreed to, and what they allowed with it: this and the next four, all day, or always. */
  pay: z.number().int().min(0).max(1000).optional(),
  allow: z.enum(ALLOWS).optional(),
  /** Answer with my own AI account (lib/ai/own). */
  own: z.boolean().optional(),
  /** The kept answer the last reply was. */
  of: z.uuid().optional(),
  temp: z.boolean().optional(),
  style: z.object({ length: z.enum(LENGTHS), address: z.enum(ADDRESSES), first: z.enum(FIRSTS) }).optional(),
  photo: z.string().max(PHOTO_MAX).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/).optional(),
});

/*
 * Disha, the site's assistant (lib/help/disha.ts). The session decides whose account data it may
 * read. A member's conversation is kept by /api/help/chats, not here; here only the anonymised
 * question, so editors see what people ask.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("normal", `helpagent:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success || (!p.data.message && !p.data.code && !p.data.photo && !p.data.pictured)) return json({ error: "invalid" }, 400);
  const { locale, photo, ...rest } = p.data;
  const person = await personOf(user?.id ?? null, req);
  const ask = (onStep?: (step: RunStep) => void, stopped?: AbortSignal) => dishaReply({ ...rest, person, onStep, stopped, uiLocale: locale, viewer: user ? { id: user.id, name: user.name } : null, photo: photo ? Uint8Array.from(atob(photo), (c) => c.charCodeAt(0)).buffer : undefined });
  if (!req.headers.get("accept")?.includes("application/x-ndjson")) return ask().then(json, errorResponse);
  /*
   * One JSON line per step while the AI teacher works, then the reply. The answer itself is never sent in
   * pieces: it is checked first, and one that fails the checks must not be seen.
   */
  const line = new TextEncoder();
  const stop = new AbortController();
  const stream = new ReadableStream<Uint8Array>({
    start(out) {
      const say = (v: object) => {
        try {
          out.enqueue(line.encode(`${JSON.stringify(v)}\n`));
        } catch {
          /* they stopped waiting */
        }
      };
      const work = ask((step) => say({ step }), stop.signal)
        .then((reply) => say({ reply }))
        .catch((err) => {
          console.error("[disha]", err instanceof Error ? err.message : err);
          say({ error: "connection" });
        })
        .then(() => {
          try {
            out.close();
          } catch {
            /* closed by the browser */
          }
        });
      // They may leave before the end: the credits held for it must still be given back.
      try {
        getCloudflareContext().ctx.waitUntil(work);
      } catch {
        /* not on Workers */
      }
    },
    cancel: () => stop.abort(),
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store, no-transform", "x-accel-buffering": "no" } });
}
