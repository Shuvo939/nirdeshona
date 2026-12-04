import { searchExercises } from "@/lib/admin/queries";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { json } from "@/lib/http";

/** Exercise picker for the Markdown editor (teacher+). */
export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user || !roleAtLeast(user.role, "teacher")) return json({ error: "forbidden" }, 403);
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const res = json({ items: await searchExercises(q) });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
