import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { summarizeCourse } from "@/lib/notes/summary";

const Body = z.object({ courseId: z.uuid(), lang: z.enum(["bn", "en"]) });

/** AI summary of the signed-in person's notes in one course (lib/notes/summary). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `notesum:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await summarizeCourse({ userId: user.id, courseId: p.data.courseId, lang: p.data.lang });
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "empty" || r.error === "too_short" ? 400 : 503);
  } catch (err) {
    console.error("[notes summary]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
