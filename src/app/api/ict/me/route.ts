import { getSessionUser } from "@/lib/auth/session";
import { ictSummary } from "@/lib/ict/progress";
import { json } from "@/lib/http";

/** The signed-in student's HSC ICT progress (the course pages themselves are the same for everyone). */
export async function GET() {
  const user = await getSessionUser().catch(() => null);
  if (!user) return json({ user: null });
  const res = json({ user: { id: user.id, name: user.name }, ...(await ictSummary(user.id)) });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
