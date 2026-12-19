import { describe, expect, it } from "vitest";

import { abs, articleLd, breadcrumbLd, courseLd, ldString, profileLd, siteLd } from "./json-ld";

describe("json-ld", () => {
  it("makes absolute URLs and keeps full ones", () => {
    expect(abs("/bn/blog")).toMatch(/^https?:\/\/[^/]+\/bn\/blog$/);
    expect(abs("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png");
  });

  it("article: drops empty fields, falls back to the organisation as author", () => {
    const a = articleLd({ url: "/bn/x/y/z", title: "শিরোনাম", locale: "bn", publishedAt: new Date("2026-12-01T00:00:00Z"), authors: [], description: null });
    expect(a["@type"]).toBe("Article");
    expect(a.description).toBeUndefined();
    expect(a.image).toBeUndefined();
    expect(a.dateModified).toBe("2026-12-01T00:00:00.000Z");
    expect(a.author).toEqual([{ "@id": abs("/#org") }]);
  });

  it("course: rating only with reviews, free offer", () => {
    const base = { url: "/bn/courses/c", title: "C", locale: "bn", lessons: 4, minutes: 150 };
    expect(courseLd({ ...base, rating: 4.5, reviews: 0 }).aggregateRating).toBeUndefined();
    const c = courseLd({ ...base, rating: 4.5, reviews: 3, instructor: "শিক্ষক" });
    expect(c.aggregateRating).toMatchObject({ ratingValue: 4.5, ratingCount: 3 });
    expect(c.offers).toMatchObject({ price: 0, category: "Free" });
    expect(c.hasCourseInstance).toMatchObject({ courseWorkload: "PT3H", instructor: { name: "শিক্ষক" } });
  });

  it("profile, breadcrumbs and site search", () => {
    expect(profileLd({ url: "/bn/u/rahim", name: "রহিম", username: "rahim" }).mainEntity).toMatchObject({ name: "রহিম", alternateName: "@rahim" });
    const b = breadcrumbLd([{ label: "হোম", href: "/bn" }, { label: "পাতা" }]);
    expect((b.itemListElement as unknown[])[1]).toEqual({ "@type": "ListItem", position: 2, name: "পাতা" });
    expect(JSON.stringify(siteLd("bn"))).toContain("/bn/search?q={q}");
    // Site name for Google in both scripts and the domain, on the domain root.
    const site = (siteLd("bn")["@graph"] as Record<string, unknown>[]).find((x) => x["@type"] === "WebSite")!;
    expect(site.alternateName).toContain("Nirdeshona");
    expect(String(site.url)).toMatch(/\/$/);
  });

  it("cannot break out of the script tag", () => {
    expect(ldString({ name: "</script><script>x" })).not.toContain("</script>");
  });
});
