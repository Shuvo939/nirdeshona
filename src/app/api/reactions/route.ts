import { z } from "zod";

import { commentReactors } from "@/lib/community/comments";
import { articleReactors } from "@/lib/community/reactions";
import { threadReactors } from "@/lib/forum/reactions";
import { json } from "@/lib/http";

const Query = z.object({ target: z.enum(["article", "comment", "thread"]), id: z.uuid() });

/** Who reacted to an article, a post or question, or a comment (names and photos are already public beside comments). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = Query.safeParse({ target: url.searchParams.get("target"), id: url.searchParams.get("id") });
  if (!q.success) return json({ error: "invalid" }, 400);
  const people = await (q.data.target === "article" ? articleReactors(q.data.id) : q.data.target === "thread" ? threadReactors(q.data.id) : commentReactors(q.data.id)).catch(() => []);
  const res = json({ people });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
