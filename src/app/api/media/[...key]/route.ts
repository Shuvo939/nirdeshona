import { getObject } from "@/lib/storage/r2";

// Serves files from the public bucket when no CDN domain (R2_PUBLIC_URL) is configured.
export async function GET(_req: Request, ctx: RouteContext<"/api/media/[...key]">) {
  const { key } = await ctx.params;
  const path = key.join("/");
  if (!/^[a-z-]+\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/.test(path)) return new Response("Not found", { status: 404 });
  const obj = await getObject("public", path).catch(() => null);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "content-type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
