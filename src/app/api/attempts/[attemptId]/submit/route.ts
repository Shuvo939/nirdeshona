import { getSessionUser } from "@/lib/auth/session";
import { submitAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/submit">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const { attemptId } = await ctx.params;
  try {
    const attempt = await submitAttempt(attemptId, user.id);
    return json({ status: attempt.status });
  } catch (err) {
    return errorResponse(err);
  }
}
