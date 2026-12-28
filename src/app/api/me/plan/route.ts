import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { memberPlan } from "@/lib/plans/member";

/** What the signed-in person already has, so that the (cached) pricing page never offers it again. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const res = json(await memberPlan(user.id));
  res.headers.set("cache-control", "private, no-store");
  return res;
}
