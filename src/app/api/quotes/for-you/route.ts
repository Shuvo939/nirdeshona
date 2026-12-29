import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json, sameOrigin } from "@/lib/http";
import { quotesForYou } from "@/lib/quotes/for-you";

const weights = z.record(z.string().max(120), z.number().finite().min(0).max(1e13));
const Body = z.object({
  locale: z.enum(["bn", "en"]),
  seed: z.string().regex(/^[a-z0-9]{1,16}$/),
  /** Quotes already on the page. */
  skip: z.array(z.uuid()).max(1500).default([]),
  /** A visitor's history as their browser keeps it; a member's comes from the database. */
  signals: z.object({ read: weights.optional(), seen: weights.optional(), seenAt: weights.optional(), cats: weights.optional(), authors: weights.optional(), less: weights.optional() }).default({}),
});

/** The next quotes for this reader. Personal, so never cached. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const raw = await req.text();
  if (raw.length > 100_000) return json({ error: "too_large" }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const b = Body.safeParse(body);
  if (!b.success) return json({ error: "invalid" }, 400);
  const user = await getSessionUser().catch(() => null);
  const page = await quotesForYou({ ...b.data, userId: user?.id ?? null, limit: 12 }).catch((e) => (console.error("[quotes for you]", e), null));
  return page ? json(page) : json({ error: "failed" }, 503);
}
