import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { CUSTOM_COUNT_MAX, CUSTOM_COUNT_MIN, CUSTOM_DIFFICULTIES, CUSTOM_SOURCES, CUSTOM_TYPES } from "@/lib/exam/custom";
import { drawPractice } from "@/lib/exam/practice";
import { rateLimited } from "@/lib/edge";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({
  levelId: z.uuid().nullable().optional(),
  subjectIds: z.array(z.uuid()).max(40).optional(),
  chapterIds: z.array(z.uuid()).max(100).optional(),
  types: z.array(z.enum(CUSTOM_TYPES)).max(CUSTOM_TYPES.length).optional(),
  difficulties: z.array(z.enum(CUSTOM_DIFFICULTIES)).max(3).optional(),
  source: z.enum(CUSTOM_SOURCES).optional(),
  count: z.number().int().min(CUSTOM_COUNT_MIN).max(CUSTOM_COUNT_MAX),
  shuffleOptions: z.boolean().optional(),
  locale: z.enum(["bn", "en"]),
});

// Practice mode: random questions for the builder's filters. Nothing is saved (see lib/exam/practice.ts).
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("normal", `practice-draw:${user.id}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    const questions = await drawPractice(user.id, parsed.data);
    if (questions.length < Math.min(3, parsed.data.count)) return json({ error: "invalid" }, 400);
    return json({ questions });
  } catch (err) {
    return errorResponse(err);
  }
}
