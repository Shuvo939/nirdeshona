import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { blogRoute, MAIN_HEADS } from "./blog-host.mjs";

const o = { siteOrigin: "https://nirdeshona.com" };

describe("blog.nirdeshona.com routing", () => {
  it("knows every main-site page", () => {
    const heads = new Set<string>();
    const root = "src/app/[lang]";
    for (const g of readdirSync(root, { withFileTypes: true })) {
      if (!g.isDirectory()) continue;
      const dirs = g.name.startsWith("(") ? readdirSync(`${root}/${g.name}`, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [g.name];
      for (const d of dirs) if (!d.startsWith("(") && !d.startsWith("[") && d !== "blog" && d !== "rss.xml") heads.add(d);
    }
    heads.add("documents");
    heads.add("quotes");
    expect([...heads].sort()).toEqual([...MAIN_HEADS].sort());
  });

  it("serves blog addresses from the app's /blog pages", () => {
    expect(blogRoute("blog.nirdeshona.com", "/bn", "", o)).toEqual({ path: "/bn/blog" });
    expect(blogRoute("blog.nirdeshona.com", "/bn/", "", o)).toEqual({ path: "/bn/blog" });
    expect(blogRoute("blog.nirdeshona.com", "/bn/education", "?x=1", o)).toEqual({ path: "/bn/blog/education" });
    expect(blogRoute("blog.nirdeshona.com", "/en/ssc/some-post", "", o)).toEqual({ path: "/en/blog/ssc/some-post" });
    expect(blogRoute("blog.nirdeshona.com", "/bn/blog/ssc/x", "", o)).toEqual({ path: "/bn/blog/ssc/x" });
  });

  it("passes files and APIs, sends main-site pages home", () => {
    expect(blogRoute("blog.nirdeshona.com", "/_next/static/a.js", "", o)).toBeNull();
    expect(blogRoute("blog.nirdeshona.com", "/api/me", "", o)).toBeNull();
    expect(blogRoute("blog.nirdeshona.com", "/robots.txt", "", o)).toBeNull();
    expect(blogRoute("blog.nirdeshona.com", "/bn/rss.xml", "", o)).toBeNull();
    expect(blogRoute("blog.nirdeshona.com", "/bn/login", "?next=%2Fbn", o)).toEqual({ redirect: "https://nirdeshona.com/bn/login?next=%2Fbn" });
    expect(blogRoute("blog.nirdeshona.com", "/bn/exams/x", "", o)).toEqual({ redirect: "https://nirdeshona.com/bn/exams/x" });
    expect(blogRoute("blog.nirdeshona.com", "/", "", o)).toEqual({ redirect: "https://blog.nirdeshona.com/bn" });
    expect(blogRoute("blog.nirdeshona.com", "/xyz", "", o)).toEqual({ redirect: "https://nirdeshona.com/xyz" });
  });

  it("moves the main site's /blog to the blog host, except the Worker's own re-renders", () => {
    expect(blogRoute("nirdeshona.com", "/bn/blog", "", o)).toEqual({ redirect: "https://blog.nirdeshona.com/bn", permanent: true });
    expect(blogRoute("nirdeshona.com", "/en/blog/ssc/p", "?a=1", o)).toEqual({ redirect: "https://blog.nirdeshona.com/en/ssc/p?a=1", permanent: true });
    expect(blogRoute("nirdeshona.com", "/bn/blogger", "", o)).toBeNull();
    expect(blogRoute("nirdeshona.com", "/bn/exams", "", o)).toBeNull();
    expect(blogRoute("nirdeshona.com", "/bn/blog/x", "", { ...o, revalidate: true })).toBeNull();
  });
});
