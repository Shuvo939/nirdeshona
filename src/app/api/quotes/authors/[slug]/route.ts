import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json, sameOrigin } from "@/lib/http";
import { followAuthor, followsAuthor } from "@/lib/quotes/queries";

const Slug = z.string().regex(/^[a-z0-9-]{1,90}$/);
const own = (body: unknown) => {
  const res = json(body);
  res.headers.set("cache-control", "private, no-store");
  return res;
};

/** Does the reader follow this author? */
export async function GET(_req: Request, ctx: RouteContext<"/api/quotes/authors/[slug]">) {
  const slug = Slug.safeParse((await ctx.params).slug);
  if (!slug.success) return json({ error: "not_found" }, 404);
  const user = await getSessionUser();
  return own({ on: user ? await followsAuthor(user.id, slug.data) : false });
}

/** Follow or unfollow. */
export async function POST(req: Request, ctx: RouteContext<"/api/quotes/authors/[slug]">) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const slug = Slug.safeParse((await ctx.params).slug);
  const body = z.object({ on: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!slug.success || !body.success) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  if (!user) return json({ error: "login_required" }, 401);
  const followers = await followAuthor(user.id, slug.data, body.data.on);
  return followers === null ? json({ error: "not_found" }, 404) : own({ on: body.data.on, followers });
}
