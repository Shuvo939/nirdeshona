import { isLocale } from "@/lib/i18n/config";
import { search } from "@/lib/search";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";

export async function GET(req: Request) {
  if (await rateLimited("normal", `search:${ipOf(req)}`)) return tooMany();
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "";
  const lang = url.searchParams.get("lang");
  const hits = await search(q, isLocale(lang) ? lang : "bn", 5);
  return Response.json({ hits }, { headers: { "cache-control": "public, max-age=60, s-maxage=300" } });
}
