import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { quoteHourOf } from "@/lib/quotes/daily";

/** The hour the reader asked for the quote of the day; null = off. */
export async function GET() {
  const user = await getSessionUser();
  const res = json({ hour: user ? await quoteHourOf(user.id) : null });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
