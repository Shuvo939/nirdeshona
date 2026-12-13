import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { checkWriting } from "@/lib/writing";
import { ANSWER_MAX, LEVELS, MARKS, QUESTION_MAX } from "@/lib/writing/rules";

const Body = z.object({
  question: z.string().trim().min(5).max(QUESTION_MAX),
  answer: z.string().trim().min(1).max(ANSWER_MAX),
  marks: z.number().refine((m) => (MARKS as readonly number[]).includes(m)),
  level: z.enum(LEVELS).nullable().default(null),
  lang: z.enum(["bn", "en"]),
});

/** Practice feedback on a written answer (lib/writing). Signed-in only; nothing is stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `writing:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await checkWriting(user.id, p.data);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "too_short" ? 400 : 503);
  } catch (err) {
    console.error("[writing]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
