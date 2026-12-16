import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { myPrefs } from "@/lib/prefs";

/** The signed-in member's layout, display choices and profile basics (the browser keeps a copy). */
export async function GET() {
  const user = await getSessionUser();
  const res = json(user ? { ok: true, ...(await myPrefs(user.id)) } : { ok: false });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
