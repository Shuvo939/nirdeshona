import { z } from "zod";

import { OAUTH_COOKIE, startRouter } from "@/lib/ai/own";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

const Body = z.object({ lang: z.enum(["bn", "en"]), limit: z.number().min(1).max(100).multipleOf(0.01), auto: z.boolean(), consent: z.literal(true), tab: z.boolean().optional() });

/** OpenRouter in one tap: gives the address to go to. The page goes there itself (the site's CSP lets no form leave it). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `own-ai:${user.id}`)) return json({ error: "slow_down" }, 429);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  const callback = new URL("/api/account/ai/openrouter/callback", req.url);
  const { lang, limit, auto, tab } = p.data;
  const go = await startRouter(user.id, { callback: callback.toString(), limit, lang, auto, tab: !!tab });
  if (!go) return json({ error: "off" }, 403);
  const res = json({ url: go.url });
  res.cookies.set(OAUTH_COOKIE, go.cookie, { httpOnly: true, secure: callback.protocol === "https:", sameSite: "lax", maxAge: 600, path: "/api/account/ai/openrouter" });
  return res;
}
