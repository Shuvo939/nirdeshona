import { z } from "zod";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { courseThreadAccess, listCourseThread, listThread, type CommentItem } from "@/lib/community/comments";
import { translationAvailable } from "@/lib/community/translate";
import { guestCached } from "@/lib/edge";
import { json } from "@/lib/http";

const Query = z.object({ target: z.enum(["article", "lesson", "thread", "course", "quote"]), id: z.uuid(), lang: z.enum(["bn", "en"]) });

/** A comment thread with the viewer's own reactions and stored translations into `lang`. */
export async function GET(req: Request) {
  // Logged-out readers share one copy per thread for 90 s (new comments clear it, see postComment).
  return guestCached(req, 90, () => thread(req));
}

async function thread(req: Request) {
  const u = new URL(req.url);
  const q = Query.safeParse({ target: u.searchParams.get("target"), id: u.searchParams.get("id"), lang: u.searchParams.get("lang") });
  if (!q.success) return json({ error: "invalid" }, 400);
  const viewer = await getSessionUser();
  const { target: kind, id, lang } = q.data;
  let read: Promise<CommentItem[]>;
  if (kind === "lesson" || kind === "course") {
    const courseId = await courseThreadAccess({ kind, id }, viewer && { id: viewer.id, staff: roleAtLeast(viewer.role, "teacher") });
    if (!courseId) return json({ error: "not_found" }, 404);
    read = listCourseThread({ kind, id }, courseId, viewer?.id ?? null, lang);
  } else read = listThread({ kind, id }, viewer?.id ?? null, lang);
  const items = await read.catch((err) => {
    console.error(err);
    return null;
  });
  if (!items) return json({ error: "server_error" }, 500);
  const res = json({ items, canTranslate: translationAvailable() });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
