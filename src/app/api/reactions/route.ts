import { z } from "zod";

import { articleReactors } from "@/lib/community/reactions";
import { json } from "@/lib/http";

const Query = z.object({ target: z.enum(["article"]), id: z.uuid() });

/** Who reacted to an article (names and photos are already public next to their comments). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = Query.safeParse({ target: url.searchParams.get("target"), id: url.searchParams.get("id") });
  if (!q.success) return json({ error: "invalid" }, 400);
  const people = await articleReactors(q.data.id).catch(() => []);
  const res = json({ people });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
