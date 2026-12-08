import { and, desc, eq, like } from "drizzle-orm";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { getWriter } from "@/lib/blog/queries";
import { canWrite } from "@/lib/blog/rules";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";
import { json } from "@/lib/http";
import { publicUrl } from "@/lib/storage/url";

/*
 * Images a writer can pick as a cover: their own uploads. Staff (editor+) see every public image
 * in the media library. Newest first, 60 at most.
 */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const staff = roleAtLeast(user.role, "editor");
  if (!staff && !canWrite({ role: user.role, writerSince: (await getWriter(user.id))?.writerSince ?? null })) return json({ error: "forbidden" }, 403);

  const rows = await db
    .select({ key: media.key, alt: media.alt, width: media.width, height: media.height })
    .from(media)
    .where(and(eq(media.bucket, "public"), like(media.mime, "image/%"), staff ? undefined : eq(media.uploadedBy, user.id)))
    .orderBy(desc(media.createdAt))
    .limit(60);
  const res = json({ items: rows.map((r) => ({ ...r, url: publicUrl(r.key) })) });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
