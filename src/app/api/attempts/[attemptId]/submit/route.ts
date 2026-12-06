import { getSessionUserId } from "@/lib/auth/session";
import { submitAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/submit">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  // Cookie-cache session: when a live exam ends, thousands submit in the same minute.
  const userId = await getSessionUserId();
  if (!userId) return json({ error: "unauthorized" }, 401);
  const { attemptId } = await ctx.params;
  try {
    const { status } = await submitAttempt(attemptId, userId);
    return json({ status });
  } catch (err) {
    return errorResponse(err);
  }
}
