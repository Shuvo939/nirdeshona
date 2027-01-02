import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { lightOf, mineOf } from "@/lib/help/mine";
import { errorResponse, json } from "@/lib/http";

/** What the browser needs to load the right files for this member (lib/help/mine.ts); `?exam`: only whether an exam is running and how they like the answers. Never cached on the way. */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("normal", `disha-mine:${user.id}`)) return json({ error: "slow_down" }, 429);
  try {
    return json(new URL(req.url).searchParams.has("exam") ? await lightOf(user.id) : await mineOf(user.id));
  } catch (err) {
    return errorResponse(err);
  }
}
