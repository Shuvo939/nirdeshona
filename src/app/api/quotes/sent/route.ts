import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { mySubmissions } from "@/lib/quotes/submit";

/** The quotes this reader sent in, and what became of them. */
export async function GET() {
  const user = await getSessionUser();
  const res = json({ items: user ? await mySubmissions(user.id) : [] });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
