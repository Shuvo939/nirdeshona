import { z } from "zod";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getEnrollment } from "@/lib/courses";
import { courseNews } from "@/lib/courses/news";
import { guestCached } from "@/lib/edge";
import { json } from "@/lib/http";

/**
 * A course's announcements (GET ?course=<id>). Learners and staff get them in full; everyone else
 * only the titles and dates (`locked`), since a teacher may post class links in them.
 */
export async function GET(req: Request) {
  return guestCached(req, 60, () => news(req));
}

async function news(req: Request) {
  const id = z.uuid().safeParse(new URL(req.url).searchParams.get("course"));
  if (!id.success) return json({ error: "invalid" }, 400);
  const [user, items] = await Promise.all([getSessionUser().catch(() => null), courseNews(id.data)]);
  const open = !!user && (roleAtLeast(user.role, "teacher") || !!(await getEnrollment(user.id, id.data)));
  const res = json({ locked: !open, items: open ? items : items.map((i) => ({ ...i, body: "" })) });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
