import { getSessionUser } from "@/lib/auth/session";
import { startAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

export async function POST(req: Request, ctx: RouteContext<"/api/exams/[examId]/start">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const { examId } = await ctx.params;
  try {
    const attempt = await startAttempt(examId, user.id);
    return json({ attemptId: attempt.id });
  } catch (err) {
    return errorResponse(err);
  }
}
