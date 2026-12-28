import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";
import { mySets } from "@/lib/quotes/collections";

/** The reader's own collections, and which of them hold `quote`. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("quote");
  if (q && !z.uuid().safeParse(q).success) return json({ error: "invalid" }, 400);
  const user = await getSessionUser();
  const res = json({ sets: user ? await mySets(user.id, q ?? undefined) : [] });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
