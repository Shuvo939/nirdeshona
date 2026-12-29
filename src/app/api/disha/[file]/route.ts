import { bindings } from "@/lib/env";
import { manifest, shardText } from "@/lib/help/shards";

/*
 * Disha's public files where the Worker's shortcut (cf-worker-entry.mjs, dishaFile) isn't in front or found
 * nothing: a computer at home, and the minutes before the first files are made. On the live site a missing file
 * is said to be missing at once, without waking the database.
 */
const text = (body: string, age: number) => new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${age}`, "x-robots-tag": "noindex" } });

export async function GET(_req: Request, ctx: RouteContext<"/api/disha/[file]">) {
  const { file } = await ctx.params;
  if (bindings().MEDIA_BUCKET) return new Response("Not found", { status: 404, headers: { "cache-control": "public, max-age=60" } });
  const lang = /^list-(bn|en)\.json$/.exec(file)?.[1];
  if (lang) return text(JSON.stringify(await manifest(lang)), 5);
  const body = /^[A-Za-z0-9_-]{22}\.json$/.test(file) ? await shardText(file.slice(0, 22)) : null;
  return body ? text(body, 604_800) : new Response("Not found", { status: 404 });
}
