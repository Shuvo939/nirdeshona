import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { checkUsername } from "@/lib/profile";

/** Live availability check for the username field: GET /api/username?u=name → { ok, reason? }. */
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams.get("u") ?? "";
  const me = await getSessionUser();
  if (!me) return json({ ok: false, reason: "auth" }, 401);
  const res = json(await checkUsername(u.slice(0, 64), me.id));
  res.headers.set("cache-control", "no-store");
  return res;
}
