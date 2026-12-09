import { getSessionUserId } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { liveTicket } from "@/lib/live/ticket";

/** A fresh ticket for reconnecting the live socket (the first one comes with /api/me). */
export async function GET() {
  const me = await getSessionUserId();
  const res = json({ live: me ? await liveTicket(me) : null }, me ? 200 : 401);
  res.headers.set("cache-control", "private, no-store");
  return res;
}
