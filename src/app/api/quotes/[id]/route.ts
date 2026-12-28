import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { REACTIONS } from "@/lib/community/reaction-kinds";
import { json, sameOrigin } from "@/lib/http";
import { toggleQuote } from "@/lib/quotes/queries";

const Body = z.object({ action: z.enum(["like", "save"]), on: z.boolean(), kind: z.enum(REACTIONS).optional() });

/** React (a like when no kind is given) / take it back, or save / unsave one quote. */
export async function POST(req: Request, ctx: RouteContext<"/api/quotes/[id]">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const r = await toggleQuote(user.id, id, body.data.action, body.data.on, body.data.kind);
  if (!r) return json({ error: "not_found" }, 404);
  const res = json(r);
  res.headers.set("cache-control", "private, no-store");
  return res;
}
