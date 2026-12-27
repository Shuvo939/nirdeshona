import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { pointsOf } from "@/lib/points";

/** The signed-in member's own points, for the leaderboard page (which is cached for everyone). */
export async function GET() {
  const user = await getSessionUser();
  const p = user ? await pointsOf(user.id).catch(() => null) : null;
  const res = json(p ? { ok: true, total: p.total, week: p.week, rank: p.rank } : { ok: false });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
