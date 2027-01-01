import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { isOwnVisit } from "./own-visit.mjs";

describe("the Worker's own request for a page to be made again", () => {
  it("is known, and a visitor can't pass for it", () => {
    expect(isOwnVisit(new Headers({ "x-prerender-revalidate": "id", "x-isr": "1" }))).toBe(true);
    expect(isOwnVisit(new Headers({ "x-prerender-revalidate": "id", "cf-connecting-ip": "203.0.113.9" }))).toBe(false);
    expect(isOwnVisit(new Headers({ "user-agent": "curl/8" }))).toBe(false);
  });
  it("is let in before the guards against scripts and while the site is closed", () => {
    const src = readFileSync("cf-worker-entry.mjs", "utf8");
    const site = src.slice(src.indexOf("async function edgeFetchSite"));
    expect(site.indexOf("isOwnVisit(request.headers)")).toBeGreaterThan(0);
    expect(site.indexOf("isOwnVisit(request.headers)")).toBeLessThan(site.indexOf("junkVisit(request)"));
    expect(site).toMatch(/if \(!own\) \{\s+if \(junkVisit\(request\)\)[\s\S]{0,300}siteGate/);
  });
});
