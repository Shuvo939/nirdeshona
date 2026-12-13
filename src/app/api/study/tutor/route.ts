import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { askTutor } from "@/lib/tutor";
import { HISTORY_TURNS, QUESTION_MAX, TURN_MAX } from "@/lib/tutor/rules";

const Body = z.object({
  question: z.string().trim().min(2).max(QUESTION_MAX),
  lang: z.enum(["bn", "en"]),
  history: z
    .array(z.object({ role: z.enum(["user", "tutor"]), text: z.string().max(TURN_MAX * 4) }))
    .max(HISTORY_TURNS * 2)
    .default([]),
});

/** The AI tutor (lib/tutor). Signed-in only; the conversation is not stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `tutor:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await askTutor({ userId: user.id, question: p.data.question, history: p.data.history, lang: p.data.lang });
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : 503);
  } catch (err) {
    console.error("[tutor]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
