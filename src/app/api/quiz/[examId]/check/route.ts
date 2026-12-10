import { z } from "zod";

import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { checkQuiz } from "@/lib/quiz";

const Body = z.object({
  answers: z.record(z.uuid(), z.array(z.uuid()).max(12)).refine((a) => Object.keys(a).length <= 100, "too many"),
});

/**
 * Check one round of an embedded quiz (article block or iframe). Anonymous and stateless: the
 * iframe page is served from this site, so the request is same-origin there too.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/quiz/[examId]/check">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const { examId } = await ctx.params;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success || !z.uuid().safeParse(examId).success) return json({ error: "invalid" }, 400);
  if (await rateLimited("normal", `quiz:${ipOf(req)}`)) return tooMany();
  const r = await checkQuiz(examId, body.data.answers);
  if (!r) return json({ error: "not_found" }, 404);
  return json(r);
}
