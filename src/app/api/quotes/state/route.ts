import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json, sameOrigin } from "@/lib/http";
import { viewerQuoteState } from "@/lib/quotes/queries";

const NONE = { liked: [], saved: [], mine: {} };
const Body = z.object({ ids: z.array(z.uuid()).max(60) });

/** Which of the quotes on screen the reader reacted to or saved (the lists themselves are cached). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  const state = user ? await viewerQuoteState(user.id, body.data.ids).catch(() => NONE) : NONE;
  const res = json({ signedIn: !!user, ...state });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
