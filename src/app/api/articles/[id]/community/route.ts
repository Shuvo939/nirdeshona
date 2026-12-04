import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { countThread } from "@/lib/community/comments";
import { reactionSummary } from "@/lib/community/reactions";
import { json } from "@/lib/http";

/**
 * Live reaction counts, the comment count and the viewer's own reaction and bookmark for one
 * article. The article page itself is cached; the comment thread loads from /api/comments.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/articles/[id]/community">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  const viewer = await getSessionUser();
  const [total, reactions] = await Promise.all([countThread({ kind: "article", id }).catch(() => 0), reactionSummary(id, viewer?.id ?? null)]);
  const res = json({ total, reactions });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
