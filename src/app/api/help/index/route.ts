import { headingsOf } from "@/lib/docs/headings";
import { plainText } from "@/lib/docs/plain-text";
import type { SearchEntry } from "@/lib/docs/search";
import { publishedHelp } from "@/lib/help";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { json } from "@/lib/http";

/*
 * The help centre's search index for the palette (the same one the docs use): every published
 * article with its topic, headings and plain text. Public, so it can be cached at the edge.
 */
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang");
  const locale = isLocale(lang ?? "") ? (lang as "bn" | "en") : "bn";
  const topics = getDict(locale).help.topics as Record<string, string>;
  const rows = await publishedHelp(locale).catch(() => []);
  const index: SearchEntry[] = rows.map((a) => ({
    href: `/${locale}/help/${a.slug}`,
    title: a.title,
    section: topics[a.topic] ?? a.topic,
    description: [a.summary, ...(a.keywords ?? [])].filter(Boolean).join(" "),
    headings: headingsOf(a.body).map((h) => ({ id: h.id, text: h.text })),
    text: plainText(a.body),
  }));
  const res = json(index);
  res.headers.set("cache-control", "public, max-age=300, s-maxage=600");
  return res;
}
