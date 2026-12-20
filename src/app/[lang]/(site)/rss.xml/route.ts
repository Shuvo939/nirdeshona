import { site } from "@/config/site";
import { blogFeed } from "@/lib/blog/queries";
import { isLocale } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/utils";

/** RSS 2.0 feed of the latest blog posts in one language: /bn/rss.xml, /en/rss.xml. Cached for an hour. */
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET(_req: Request, ctx: RouteContext<"/[lang]/rss.xml">) {
  const { lang } = await ctx.params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  const posts = await blogFeed(lang, 30).catch(() => []);
  const base = site.url.replace(/\/$/, "");
  const home = absoluteUrl(lang, "/blog");
  const title = lang === "en" ? "Nirdeshona Blog" : "নির্দেশনা ব্লগ";
  const description = lang === "en" ? "Writing by Nirdeshona's readers and writers" : "নির্দেশনার পাঠক আর লেখকদের লেখা";

  const items = posts
    .map((p) => {
      const link = absoluteUrl(p.locale, `/blog/${p.categorySlug ?? "general"}/${encodeURIComponent(p.slug)}`);
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">${p.id}</guid>
      ${p.publishedAt ? `<pubDate>${p.publishedAt.toUTCString()}</pubDate>` : ""}
      ${p.authorName ? `<dc:creator>${esc(p.authorName)}</dc:creator>` : ""}
      ${p.categoryName ? `<category>${esc(p.categoryName)}</category>` : ""}
      ${p.excerpt ? `<description>${esc(p.excerpt)}</description>` : ""}
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${esc(title)}</title>
    <link>${esc(home)}</link>
    <description>${esc(description)}</description>
    <language>${lang === "en" ? "en" : "bn-BD"}</language>
    <atom:link href="${esc(`${base}/${lang}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=600, s-maxage=3600" } });
}
