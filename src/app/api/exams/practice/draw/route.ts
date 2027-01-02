import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { PracticeRequest, PracticeSetup } from "@/lib/exam/custom-input";
import { drawPractice } from "@/lib/exam/practice";
import { rememberPractice } from "@/lib/exam/saved";
import { errorResponse, json, sameOrigin } from "@/lib/http";

// Learning mode: random questions for the chosen filters. Answers are not kept (lib/exam/practice.ts).
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `practice-draw:${user.id}`)) return json({ error: "slow_down" }, 429);
  const body: unknown = await req.json().catch(() => null);
  const parsed = PracticeRequest.safeParse(body);
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const questions = await drawPractice(user.id, parsed.data);
    if (questions.length < (parsed.data.questionIds ? 1 : Math.min(3, parsed.data.count))) return json({ error: "invalid" }, 400);
    // A quiz in the talk with Disha isn't their own choice of set: nothing of it is remembered.
    const passing = !!body && typeof body === "object" && "remember" in body && body.remember === false;
    if (!parsed.data.questionIds && !passing) await rememberPractice(user.id, PracticeSetup.parse(parsed.data));
    return json({ questions });
  } catch (err) {
    return errorResponse(err);
  }
}
