import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { checkPractice } from "@/lib/exam/practice";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { addCard, questionOfTheDay } from "@/lib/study";

const Body = z.object({ questionId: z.uuid(), optionIds: z.array(z.uuid()).min(1).max(6) });

// Question of the day: anyone may check it (only today's question). A signed-in student who gets it
// wrong finds it in their revision.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("normal", `qod:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const today = await questionOfTheDay();
    if (!today || today.id !== parsed.data.questionId) return json({ error: "not_found" }, 404);
    const result = await checkPractice(today.id, { optionIds: parsed.data.optionIds });
    if (!result) return json({ error: "not_found" }, 404);
    let added = false;
    if (user && !result.correct) {
      await addCard(user.id, today.id);
      added = true;
    }
    return json({ ...result, added });
  } catch (err) {
    return errorResponse(err);
  }
}
