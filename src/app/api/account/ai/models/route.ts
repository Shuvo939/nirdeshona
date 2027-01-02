import { ownModels } from "@/lib/ai/own";
import { isOwn } from "@/lib/ai/own-rules";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { json } from "@/lib/http";

/** The chat models the person's own account can use, newest first. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `own-models:${user.id}`)) return json({ error: "slow_down" }, 429);
  const provider = new URL(req.url).searchParams.get("provider");
  if (!isOwn(provider)) return json({ error: "invalid" }, 400);
  const models = await ownModels(user.id, provider).catch(() => null);
  return models ? json({ models }) : json({ error: "down" }, 503);
}
