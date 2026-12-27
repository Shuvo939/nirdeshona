import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { coachTopic } from "@/lib/coach";
import { json } from "@/lib/http";

/** One chapter of the coach's map: the kinds of mistakes and the latest questions (their own answers only). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const q = new URL(req.url).searchParams;
  const p = z.object({ subject: z.uuid(), chapter: z.uuid().nullable() }).safeParse({ subject: q.get("subject"), chapter: q.get("chapter") });
  if (!p.success) return json({ error: "invalid" }, 400);
  const res = json(await coachTopic(user.id, p.data.subject, p.data.chapter));
  res.headers.set("cache-control", "private, no-store");
  return res;
}
