import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { publicUrl } from "@/lib/storage/url";

// Counts the download, then sends the visitor to the file (R2) or the official source.
export async function GET(req: Request, ctx: RouteContext<"/api/documents/[id]/download">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [doc] = await db
    .update(documents)
    .set({ downloads: sql`${documents.downloads} + 1` })
    .where(and(eq(documents.id, id), eq(documents.status, "published")))
    .returning({ fileKey: documents.fileKey, sourceUrl: documents.sourceUrl });
  const target = doc?.fileKey ? publicUrl(doc.fileKey) : doc?.sourceUrl;
  if (!target) return new Response("Not found", { status: 404 });
  return Response.redirect(new URL(target, req.url), 302);
}
