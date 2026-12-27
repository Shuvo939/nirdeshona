import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { attemptsUsed, checkOnServer, getExercise, isAssessed, saveAttempt } from "@/lib/exercises";
import { readSettings } from "@/lib/exercises/settings";

/*
 * One finished try at an embedded exercise.
 *  - assessed blocks send `response`; the server checks it and returns the result + explanation
 *    (answers never reached the browser before this).
 *  - practice blocks were checked in the browser and send only `result`, saved for signed-in readers.
 * Guests can use both; nothing is stored for them.
 */
const Body = z.union([
  z.object({ response: z.unknown() }),
  z.object({
    result: z.object({
      score: z.number().min(0).max(1000),
      max: z.number().positive().max(1000),
      marks: z.record(z.string().max(200), z.boolean()).default({}),
    }),
  }),
]);

export async function POST(req: Request, ctx: RouteContext<"/api/exercises/[id]/attempt">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  if (await rateLimited("bulk", `exercise:${ipOf(req)}`)) return tooMany();
  const { id } = await ctx.params;
  const row = await getExercise(id);
  if (!row || row.status !== "published") return json({ error: "not_found" }, 404);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);

  const user = await getSessionUser();
  const settings = readSettings(row.settings);

  if (isAssessed(row.kind, settings)) {
    if (!("response" in parsed.data)) return json({ error: "invalid" }, 400);
    if (user && settings.attempts > 0 && (await attemptsUsed(row.id, user.id)) >= settings.attempts) {
      return json({ error: "limit" }, 429);
    }
    const result = checkOnServer(row, parsed.data.response);
    if (user) await saveAttempt(row, user.id, result, "server");
    // The solution is part of the result only when the author allows showing it.
    const shown = settings.showSolution ? result : { ...result, solution: undefined, items: result.items?.map((r) => ({ ...r, solution: undefined })) };
    return json({ result: shown, explanation: row.explanation, saved: !!user });
  }

  if (!("result" in parsed.data)) return json({ error: "invalid" }, 400);
  const r = parsed.data.result;
  if (user) await saveAttempt(row, user.id, { score: Math.min(r.score, r.max), max: r.max, marks: r.marks }, "browser");
  return json({ saved: !!user });
}
