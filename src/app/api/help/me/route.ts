import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { forget, knownOf, saveStyle } from "@/lib/help/known";
import { ADDRESSES, FIRSTS, LENGTHS } from "@/lib/help/style";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Style = z.object({ length: z.enum(LENGTHS), address: z.enum(ADDRESSES), first: z.enum(FIRSTS) });
const Key = z.string().min(3).max(80).regex(/^(t|c):[\p{L}\p{M}\p{N}#:/_-]+$/u);

const member = async (req: Request, write: boolean) => {
  if (write && !sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  return (await rateLimited("normal", `disha-me:${user.id}`)) ? json({ error: "slow_down" }, 429) : user;
};

/** What Disha knows about the reader (lib/help/known.ts), for the reader alone. */
export async function GET(req: Request) {
  const user = await member(req, false);
  if (user instanceof Response) return user;
  return knownOf(user.id, new URL(req.url).searchParams.get("locale") === "en" ? "en" : "bn").then(json, errorResponse);
}
/** How they like her answers. */
export async function PUT(req: Request) {
  const user = await member(req, true);
  if (user instanceof Response) return user;
  const p = Style.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  return saveStyle(user.id, p.data).then((style) => json({ style }), errorResponse);
}
/** One learned thing (`?key=`) or all of them (`?all=1`), deleted. */
export async function DELETE(req: Request) {
  const user = await member(req, true);
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  const key = Key.safeParse(q.get("key"));
  if (!key.success && q.get("all") !== "1") return json({ error: "invalid" }, 400);
  return forget(user.id, key.success ? key.data : "all").then((n) => json({ n }), errorResponse);
}
