import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import {
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  CUSTOM_DIFFICULTIES,
  CUSTOM_PACE_MAX,
  CUSTOM_PACE_MIN,
  CUSTOM_SOURCES,
  CUSTOM_TOTAL_MAX,
  CUSTOM_TYPES,
  createCustomQuiz,
} from "@/lib/exam/custom";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({
  levelId: z.uuid().nullable().optional(),
  subjectIds: z.array(z.uuid()).max(40).optional(),
  chapterIds: z.array(z.uuid()).max(100).optional(),
  types: z.array(z.enum(CUSTOM_TYPES)).max(CUSTOM_TYPES.length).optional(),
  difficulties: z.array(z.enum(CUSTOM_DIFFICULTIES)).max(3).optional(),
  source: z.enum(CUSTOM_SOURCES).optional(),
  count: z.number().int().min(CUSTOM_COUNT_MIN).max(CUSTOM_COUNT_MAX),
  // 0 = no timer; otherwise any pace in range.
  secondsPerQuestion: z.number().int().refine((n) => n === 0 || (n >= CUSTOM_PACE_MIN && n <= CUSTOM_PACE_MAX)),
  totalMinutes: z.number().int().min(1).max(CUSTOM_TOTAL_MAX).nullable().optional(),
  shuffleOptions: z.boolean().optional(),
  locale: z.enum(["bn", "en"]),
});

// Build a private practice quiz from the question bank and start it.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const attempt = await createCustomQuiz(user.id, parsed.data);
    return json({ attemptId: attempt.id });
  } catch (err) {
    return errorResponse(err);
  }
}
