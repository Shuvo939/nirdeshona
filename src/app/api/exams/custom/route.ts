import { getSessionUser } from "@/lib/auth/session";
import { createCustomQuiz } from "@/lib/exam/custom";
import { PracticeRequest, PracticeSetup } from "@/lib/exam/custom-input";
import { rememberPractice } from "@/lib/exam/saved";
import { errorResponse, json, sameOrigin } from "@/lib/http";

// Build a private practice quiz from the question bank and start it.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const parsed = PracticeRequest.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const attempt = await createCustomQuiz(user.id, parsed.data);
    if (!parsed.data.questionIds) await rememberPractice(user.id, PracticeSetup.parse(parsed.data));
    return json({ attemptId: attempt.id });
  } catch (err) {
    return errorResponse(err);
  }
}
