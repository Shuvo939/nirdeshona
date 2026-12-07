import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { ensureGuest } from "@/lib/exam/guest";
import { startAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

export async function POST(req: Request, ctx: RouteContext<"/api/exams/[examId]/start">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  const { examId } = await ctx.params;
  // Signed out: allowed only for exams open to guests (startAttempt checks), one start per few seconds per address.
  if (!user) {
    if (await rateLimited("normal", `guest-start:${ipOf(req)}`)) return tooMany();
  }
  try {
    const attempt = await startAttempt(examId, user ? user.id : await ensureGuest());
    return json({ attemptId: attempt.id });
  } catch (err) {
    return errorResponse(err);
  }
}
