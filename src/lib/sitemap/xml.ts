/* The two kinds of sitemap file, as text. */
export type SiteEntry = { url: string; lastModified?: Date | string | null; changeFrequency?: "daily" | "weekly" | "monthly"; priority?: number; /** The same page in other languages. */ languages?: Record<string, string> };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';

export const urlsXml = (list: SiteEntry[]) =>
  `${HEAD}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${list
    .map((e) => `<url><loc>${esc(e.url)}</loc>${Object.entries(e.languages ?? {}).map(([l, u]) => `<xhtml:link rel="alternate" hreflang="${esc(l)}" href="${esc(u)}"/>`).join("")}${e.lastModified ? `<lastmod>${new Date(e.lastModified).toISOString()}</lastmod>` : ""}${e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : ""}${e.priority ? `<priority>${e.priority}</priority>` : ""}</url>`)
    .join("\n")}\n</urlset>\n`;

export const filesXml = (urls: string[]) => `${HEAD}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<sitemap><loc>${esc(u)}</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`;

export const xml = (body: string) => new Response(body, { headers: { "content-type": "application/xml; charset=utf-8" } });
