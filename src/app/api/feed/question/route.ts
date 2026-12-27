import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { checkPractice } from "@/lib/exam/practice";
import { rememberQuestion } from "@/lib/feed/activity";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { addCard } from "@/lib/study";

const Body = z.object({ questionId: z.uuid(), optionIds: z.array(z.uuid()).min(1).max(6) });

/**
 * A question answered inside the community feed. Checked by the practice rules (never a question of
 * a live exam). A member's wrong answer goes to their revision, and the feed remembers which
 * questions they had, so the same one doesn't come back.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser().catch(() => null);
  if (await rateLimited("normal", `feedq:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const { questionId, optionIds } = parsed.data;
    const result = await checkPractice(questionId, { optionIds });
    if (!result) return json({ error: "not_found" }, 404);
    if (user) await Promise.all([result.correct ? null : addCard(user.id, questionId), rememberQuestion(user.id, questionId)]);
    return json({ ...result, added: !!user && !result.correct });
  } catch (err) {
    return errorResponse(err);
  }
}
