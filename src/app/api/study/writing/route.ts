import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { checkWriting } from "@/lib/writing";
import { ANSWER_MAX, LEVELS, PARTS_MAX, QUESTION_MAX } from "@/lib/writing/rules";

const Body = z.object({
  question: z.string().trim().max(QUESTION_MAX),
  parts: z
    .array(z.object({ label: z.string().max(8), answer: z.string().trim().max(ANSWER_MAX), marks: z.number().min(0.5).max(20).multipleOf(0.5) }))
    .min(1)
    .max(PARTS_MAX)
    .refine((ps) => ps.reduce((s, p) => s + p.answer.length, 0) <= ANSWER_MAX),
  /** A question of the bank: its text and marks come from there (lib/writing/bank). */
  bankId: z.uuid().nullable().default(null),
  /** The check this one improves on. */
  parentId: z.uuid().nullable().default(null),
  level: z.enum(LEVELS).nullable().default(null),
  lang: z.enum(["bn", "en"]),
}).refine((b) => b.bankId || b.question.length >= 5);

/** Practice feedback on a written answer (lib/writing). Signed-in only; kept in their own history. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `writing:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await checkWriting(user.id, p.data);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "exam" ? 409 : r.error === "too_short" ? 400 : r.error === "gone" ? 404 : 503);
  } catch (err) {
    console.error("[writing]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
