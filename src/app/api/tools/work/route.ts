import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { KEEP, KEEP_MAX, KEEP_SETS, withoutPictures, type Work } from "@/lib/tools/keep";
import { dropWork, keepWork, keptSets, keptWork } from "@/lib/tools/keep-store";

const Set_ = z.enum(KEEP_SETS);
const Body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("put"), set: Set_, work: z.record(z.string(), z.unknown()), base: z.number().int().min(0).max(8.64e15), start: z.boolean().default(false) }),
  z.object({ op: z.literal("drop"), set: Set_ }),
]);

/** What this member keeps: the list, or one kind of work (?set=). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const asked = new URL(req.url).searchParams.get("set");
  if (!asked) return json({ sets: await keptSets(user.id) });
  const set = Set_.safeParse(asked);
  if (!set.success) return json({ error: "invalid" }, 400);
  return json({ kept: await keptWork(user.id, set.data) });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `toolwork:${user.id}`)) return tooMany();
  const text = await req.text();
  if (text.length > KEEP_MAX) return json({ error: "big" }, 413);
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    // Answered below.
  }
  const p = Body.safeParse(raw);
  if (!p.success) return json({ error: "invalid" }, 400);
  const b = p.data;
  if (b.op === "drop") {
    await dropWork(user.id, b.set);
    return json({ ok: true });
  }
  // Only the set's own keys, and no picture, whatever a page sends.
  const work = Object.fromEntries(KEEP[b.set].flatMap((k) => (b.work[k] === undefined ? [] : [[k, withoutPictures(b.work[k])]]))) as Work;
  if (!Object.keys(work).length) return json({ error: "invalid" }, 400);
  const r = await keepWork(user.id, b.set, work, b.base, b.start);
  return typeof r === "string" ? json({ error: r }, 409) : json({ ok: true, at: r.at });
}
