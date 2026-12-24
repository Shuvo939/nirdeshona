import { describe, expect, it } from "vitest";

import { activeAdminLink, adminCreateFor, adminGroupsFor, ADMIN_GROUPS } from "./admin-sections";

const teacher = { content: false, admin: false, owner: false };
const editor = { content: true, admin: false, owner: false };
const owner = { content: true, admin: true, owner: true };
const hrefs = (a: typeof teacher) => adminGroupsFor(a).flatMap((g) => g.links.map((l) => l.href));

describe("admin sections", () => {
  it("gives teachers the exam tools only", () => {
    const h = hrefs(teacher);
    expect(h).toContain("/questions");
    expect(h).toContain("/review");
    expect(h).not.toContain("/blog");
    expect(h).not.toContain("/users");
    expect(adminGroupsFor(teacher).map((g) => g.title)).not.toContain("Platform");
  });

  it("adds content for editors and everything for the owner", () => {
    expect(hrefs(editor)).toContain("/blog");
    expect(hrefs(editor)).not.toContain("/settings");
    expect(hrefs(owner)).toHaveLength(ADMIN_GROUPS.flatMap((g) => g.links).length);
    expect(adminCreateFor(teacher).map((c) => c.href)).not.toContain("/articles/new");
    expect(adminCreateFor(editor).map((c) => c.href)).toContain("/articles/new");
  });

  it("counts the post editor under /articles as Blog posts", () => {
    expect(activeAdminLink(ADMIN_GROUPS, "/bn/admin", "/bn/admin/articles/abc")?.href).toBe("/blog");
    expect(activeAdminLink(ADMIN_GROUPS, "/bn/admin", "/bn/admin/blog")?.href).toBe("/blog");
  });

  it("keeps every group short", () => {
    for (const g of ADMIN_GROUPS) expect(g.links.length).toBeLessThanOrEqual(6);
  });

  it("has no duplicate pages", () => {
    const all = ADMIN_GROUPS.flatMap((g) => g.links.map((l) => l.href));
    expect(new Set(all).size).toBe(all.length);
  });

  it("matches the deepest section for the current path", () => {
    const g = adminGroupsFor(owner);
    expect(activeAdminLink(g, "/bn/admin", "/bn/admin")?.label).toBe("Dashboard");
    expect(activeAdminLink(g, "/bn/admin", "/bn/admin/questions/import")?.href).toBe("/questions");
    expect(activeAdminLink(g, "/bn/admin", "/bn/admin/exams-x")).toBeUndefined();
  });
});
