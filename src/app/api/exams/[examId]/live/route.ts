import { z } from "zod";

import { examLive, boardTop } from "@/lib/counters/exam-board";
import { sharedCached } from "@/lib/edge";
import { getPaper } from "@/lib/exam/paper";
import { json } from "@/lib/http";

/**
 * Live numbers for an exam page: students writing now, submitted, and (when results are public)
 * the current top five. Answered by the exam's Durable Object and the per-isolate paper cache —
 * never by Postgres directly. Nothing in it is about the viewer, so everyone (signed in or not) shares one
 * copy per Cloudflare location for 15 seconds: 50,000 open tabs no longer mean 2,500 requests a second
 * to the exam's one Durable Object.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/exams/[examId]/live">) {
  const { examId: id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  return sharedCached(req, 15, async () => {
    const paper = await getPaper(id).catch(() => null);
    if (!paper || paper.exam.custom) return json({ error: "not_found" }, 404);
    const publishAt = paper.exam.resultPublishAt;
    const showTop = !publishAt || new Date(publishAt).getTime() <= Date.now();
    const [live, top] = await Promise.all([examLive(id), showTop ? boardTop(id, 5) : null]);
    const res = json({
      live: live ? { active: live.active, submitted: live.submitted } : null,
      top: (top ?? []).map((r) => ({ name: r.name, image: r.image, score: r.score, max: r.max, timeMs: r.time_ms })),
    });
    res.headers.set("cache-control", "private, no-store");
    return res;
  });
}
