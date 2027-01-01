import { attemptActor } from "@/lib/exam/guest";
import { cancelAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

/** The learner calls off an exam they are in the middle of: nothing of it stays. Live exams refuse. */
export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/cancel">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const userId = await attemptActor(req);
  if (!userId) return json({ error: "unauthorized" }, 401);
  const { attemptId } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(attemptId)) return json({ error: "not_found" }, 404);
  try {
    await cancelAttempt(attemptId, userId);
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
