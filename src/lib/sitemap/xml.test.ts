import { describe, expect, it } from "vitest";

import { filesXml, urlsXml } from "./xml";

describe("sitemap files", () => {
  it("escapes addresses and names the other language", () => {
    const s = urlsXml([{ url: "https://x.y/bn/a?b=1&c='2'", lastModified: "2026-12-30", languages: { en: "https://x.y/en/<a>" }, changeFrequency: "daily", priority: 1 }]);
    expect(s).toContain("<loc>https://x.y/bn/a?b=1&amp;c=&apos;2&apos;</loc>");
    expect(s).toContain('hreflang="en" href="https://x.y/en/&lt;a&gt;"');
    expect(s).toContain("<lastmod>2026-12-30T00:00:00.000Z</lastmod><changefreq>daily</changefreq><priority>1</priority></url>");
  });
  it("names the files", () => expect(filesXml(["https://x.y/sitemap/blog-1.xml"])).toContain("<sitemap><loc>https://x.y/sitemap/blog-1.xml</loc></sitemap>"));
});
