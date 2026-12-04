import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { countComments, listComments } from "@/lib/community/comments";
import { reactionSummary } from "@/lib/community/reactions";
import { json } from "@/lib/http";

/**
 * Live comments and reactions for one article, plus the viewer's own reaction and bookmark.
 * The article page itself is cached; signed-in readers (and anyone who just commented) load this.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/articles/[id]/community">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  const viewer = await getSessionUser();
  const [comments, total, reactions] = await Promise.all([
    listComments(id).catch(() => []),
    countComments(id).catch(() => 0),
    reactionSummary(id, viewer?.id ?? null),
  ]);
  const res = json({ comments, total, reactions });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
