import { courseApi } from "@/lib/course-kit/api";
import { kitContent } from "@/lib/course-kit/all";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited, tooMany } from "@/lib/edge";
import { EMPTY_SETUP } from "@/lib/exam/builder";
import { createCustomQuiz } from "@/lib/exam/custom";
import { startAttempt } from "@/lib/exam/service";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { ictBank, ictPapers } from "@/lib/ict/bank";
import { ICT_TESTS, isIctTestKind } from "@/lib/ict/tests";

const Body = z.union([
  z.object({ kind: z.string().refine(isIctTestKind), chapter: z.number().int().min(1).max(6).optional(), locale: z.enum(["bn", "en"]) }),
  // A ready paper (a board paper, a creative-question paper …) of this subject.
  z.object({ paper: z.uuid() }),
]);

/** Start an HSC ICT test (chapter, model, mistakes, unseen) from the question bank, or a ready paper; returns the attempt. */
export const POST = courseApi<unknown>("test POST", async (req, _ctx, gate) => {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  if (await rateLimited("strict", `ict-test:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const closed = await gate.ask(await kitContent("ict", true), user.id, { tool: "tests" });
  if (closed) return closed;
  if ("paper" in p.data) {
    const { paper } = p.data;
    if (!(await ictPapers()).some((x) => x.id === paper)) return json({ error: "invalid" }, 400);
    try {
      return json({ attemptId: (await startAttempt(paper, user.id)).id });
    } catch (err) {
      return errorResponse(err);
    }
  }
  if (!isIctTestKind(p.data.kind)) return json({ error: "invalid" }, 400);
  const spec = ICT_TESTS[p.data.kind];
  const bank = await ictBank();
  if (!bank) return json({ error: "unavailable" }, 503);
  const chapterId = spec.scope === "chapter" && p.data.chapter ? bank.chapters[p.data.chapter]?.id : undefined;
  if (spec.scope === "chapter" && !chapterId) return json({ error: "invalid" }, 400);
  try {
    const attempt = await createCustomQuiz(user.id, {
      ...EMPTY_SETUP,
      subjectIds: [bank.subjectId],
      chapterIds: chapterId ? [chapterId] : [],
      source: spec.source,
      count: spec.count,
      secondsPerQuestion: spec.minutes ? 60 : 0,
      totalMinutes: spec.minutes,
      shuffleOptions: true,
      locale: p.data.locale,
    });
    return json({ attemptId: attempt.id });
  } catch (err) {
    return errorResponse(err);
  }
});
