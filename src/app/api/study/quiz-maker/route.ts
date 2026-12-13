import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { makeQuiz } from "@/lib/quizmaker";
import { COUNTS, TEXT_MAX } from "@/lib/quizmaker/rules";

const Body = z.object({
  text: z.string().trim().min(1).max(TEXT_MAX),
  count: z.number().refine((n) => (COUNTS as readonly number[]).includes(n)),
  lang: z.enum(["bn", "en"]),
});

/** A practice quiz from the person's own study text (lib/quizmaker). Signed-in only; nothing is stored. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `quizmaker:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await makeQuiz(user.id, p.data);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "too_short" ? 400 : r.error === "empty" ? 422 : 503);
  } catch (err) {
    console.error("[quizmaker]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
