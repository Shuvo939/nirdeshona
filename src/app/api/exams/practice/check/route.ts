import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { checkPractice } from "@/lib/exam/practice";
import { rateLimited } from "@/lib/edge";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Response = z.union([
  z.object({ optionIds: z.array(z.uuid()).max(20) }),
  z.object({ text: z.string().max(500) }),
  z.object({ value: z.string().max(60) }),
]);
const Body = z.object({ questionId: z.uuid(), response: Response.nullable() });

// Practice mode: checks one answer by the grading rules and returns the right answer. Writes nothing.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `practice-check:${user.id}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const result = await checkPractice(parsed.data.questionId, parsed.data.response);
    if (!result) return json({ error: "not_found" }, 404);
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
