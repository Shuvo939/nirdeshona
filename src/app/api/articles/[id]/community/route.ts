import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { countThread } from "@/lib/community/comments";
import { postSeed, reactionSummary, type ReactionSummary, summaryFrom } from "@/lib/community/reactions";
import { readPostStats, seedPostStats } from "@/lib/counters/post-stats";
import { guestCached } from "@/lib/edge";
import { json } from "@/lib/http";

/**
 * Live reaction counts, the comment count and the viewer's own reaction and bookmark for one
 * article. The article page itself is cached; the comment thread loads from /api/comments.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/articles/[id]/community">) {
  const { id } = await ctx.params;
  // Logged-out readers share one copy for 60 s; signed-in readers see their own reaction live.
  return guestCached(req, 60, () => counts(id));
}

async function counts(id: string) {
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  const viewer = await getSessionUser();
  // Usually answered by the post's Durable Object without touching the database.
  const cached = await readPostStats(id, viewer?.id ?? null);
  if (cached) return reply(cached.comments, summaryFrom(cached));
  const [total, reactions, seed] = await Promise.all([countThread({ kind: "article", id }).catch(() => null), reactionSummary(id, viewer?.id ?? null), postSeed(id).catch(() => null)]);
  // Seed only from a complete, successful read.
  if (seed && total !== null) await seedPostStats(id, seed.reactions, seed.saves, total);
  return reply(total ?? 0, reactions);
}

function reply(total: number, reactions: ReactionSummary) {
  const res = json({ total, reactions });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
