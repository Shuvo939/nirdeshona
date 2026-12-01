import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { saveAnswer } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Response = z.union([
  z.object({ optionIds: z.array(z.uuid()).max(20) }),
  z.object({ text: z.string().max(20_000) }),
  z.object({ blanks: z.array(z.string().max(500)).max(20) }),
  z.object({ value: z.string().max(100) }),
  z.object({ pairs: z.record(z.string(), z.string()) }),
]);

const Body = z.object({ questionId: z.uuid(), response: Response });

// Autosave one answer (debounced by the client).
export async function POST(req: Request, ctx: RouteContext<"/api/attempts/[attemptId]/answer">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const { attemptId } = await ctx.params;
  try {
    await saveAnswer(attemptId, user.id, parsed.data.questionId, parsed.data.response);
    return json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    return errorResponse(err);
  }
}
