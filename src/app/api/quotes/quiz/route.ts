import { z } from "zod";

import { json } from "@/lib/http";
import { quizPool } from "@/lib/quotes/queries";

/** The pool "Whose words?" asks from: the same for everyone, so one read serves many players. */
export async function GET(req: Request) {
  const locale = z.enum(["bn", "en"]).safeParse(new URL(req.url).searchParams.get("locale"));
  if (!locale.success) return json({ error: "invalid" }, 400);
  const items = await quizPool(locale.data).catch(() => null);
  if (!items) return json({ error: "failed" }, 503);
  const res = json({ items });
  res.headers.set("cache-control", "public, max-age=300, s-maxage=1800");
  return res;
}
