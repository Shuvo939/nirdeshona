import { eq } from "drizzle-orm";

import { getSessionUser, roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { tutorProfiles } from "@/lib/db/schema";
import { getObject } from "@/lib/storage/r2";

/**
 * A tutor's verification document, from the private bucket. Only the tutor and staff (editor+)
 * may open it; nothing is cached anywhere on the way.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/tutors/doc/[userId]">) {
  const { userId } = await ctx.params;
  const me = await getSessionUser();
  if (!me || (me.id !== userId && !roleAtLeast(me.role, "editor"))) return new Response("Not found", { status: 404 });
  const [t] = await db.select({ key: tutorProfiles.docKey }).from(tutorProfiles).where(eq(tutorProfiles.userId, userId));
  if (!t?.key) return new Response("Not found", { status: 404 });
  const obj = await getObject("private", t.key).catch(() => null);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
