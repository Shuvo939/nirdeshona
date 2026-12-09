import { z } from "zod";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { canUseThread, listThread } from "@/lib/community/comments";
import { translationAvailable } from "@/lib/community/translate";
import { guestCached } from "@/lib/edge";
import { json } from "@/lib/http";

const Query = z.object({ target: z.enum(["article", "lesson", "thread"]), id: z.uuid(), lang: z.enum(["bn", "en"]) });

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
  const target = { kind: q.data.target, id: q.data.id };
  if (target.kind === "lesson" && !(await canUseThread(target, viewer && { id: viewer.id, staff: roleAtLeast(viewer.role, "teacher") }))) {
    return json({ error: "not_found" }, 404);
  }
  const items = await listThread(target, viewer?.id ?? null, q.data.lang).catch((err) => {
    console.error(err);
    return null;
  });
  if (!items) return json({ error: "server_error" }, 500);
  const res = json({ items, canTranslate: translationAvailable() });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
