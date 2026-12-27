import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

const go = (path: string, cookie = "") => {
  const r = proxy(new NextRequest(`https://nirdeshona.com${path}`, { headers: cookie ? { cookie } : {} }));
  const to = r.headers.get("location");
  return { status: r.status, to: to ? decodeURIComponent(to.replace("https://nirdeshona.com", "")) : null };
};

describe("proxy", () => {
  it("signs a visitor in and opens the very page they asked for", () => {
    expect(go("/bn/dashboard/results?page=2")).toEqual({ status: 307, to: "/bn/login?next=/bn/dashboard/results?page=2" });
    expect(go("/en/account")).toEqual({ status: 307, to: "/en/login?next=/en/account" });
    expect(go("/bn/accounting").to).toBeNull();
  });
  it("lets a member through", () => {
    expect(go("/bn/dashboard/results", "nd.session_token=x").to).toBeNull();
  });
  it("sends old assistant links to the help centre", () => {
    expect(go("/bn/help/ask")).toEqual({ status: 308, to: "/bn/help?sathi=1" });
    expect(go("/en/help/ask?q=hi")).toEqual({ status: 308, to: "/en/help?sathi=hi" });
  });
  it("sends the old addresses of Disha's answers to her own part of the admin", () => {
    const id = "3f1c2a9e-1111-2222-3333-444455556666";
    const admin = (path: string) => proxy(new NextRequest(`https://admin.nirdeshona.com${path}`, { headers: { cookie: "nd.session_token=x" } })).headers.get("location") ?? "";
    expect(admin("/en/admin/sathi")).toMatch(/\/en\/admin\/disha\/knowledge$/);
    expect(admin(`/en/admin/sathi/${id}`)).toMatch(new RegExp(`/en/admin/disha/knowledge/${id}$`));
  });
  it("adds the language", () => {
    expect(go("/exams").to).toBe("/bn/exams");
  });
});
