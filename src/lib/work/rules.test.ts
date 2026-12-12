import { describe, expect, it } from "vitest";

import { acceptsApplications, ApplyInput, openingSlug } from "./rules";

const ok = { name: "রিয়া", email: "riya@example.com", message: "আমি তিন বছর ধরে এইচএসসির পদার্থবিজ্ঞান পড়াই, প্রশ্ন বানাতে চাই।", consent: "on" };

describe("work with us", () => {
  it("accepts a complete application and fills defaults", () => {
    const r = ApplyInput.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toMatchObject({ openingId: null, area: "other", link: null, phone: "" });
  });

  it("needs consent, a real message and an https link", () => {
    expect(ApplyInput.safeParse({ ...ok, consent: undefined }).success).toBe(false);
    expect(ApplyInput.safeParse({ ...ok, message: "hi" }).success).toBe(false);
    expect(ApplyInput.safeParse({ ...ok, link: "javascript:alert(1)" }).success).toBe(false);
    expect(ApplyInput.safeParse({ ...ok, link: "http://example.com/cv" }).success).toBe(false);
    expect(ApplyInput.safeParse({ ...ok, link: "https://drive.google.com/file/x" }).success).toBe(true);
    expect(ApplyInput.safeParse({ ...ok, phone: "01712<script>" }).success).toBe(false);
  });

  it("knows when an opening takes applications", () => {
    expect(acceptsApplications({ status: "open", applyUntil: null }, "2026-12-13")).toBe(true);
    expect(acceptsApplications({ status: "open", applyUntil: "2026-12-13" }, "2026-12-13")).toBe(true);
    expect(acceptsApplications({ status: "open", applyUntil: "2026-12-12" }, "2026-12-13")).toBe(false);
    expect(acceptsApplications({ status: "draft", applyUntil: null }, "2026-12-13")).toBe(false);
  });

  it("makes ASCII slugs", () => {
    expect(openingSlug("Content writer (volunteer)")).toBe("content-writer-volunteer");
    expect(openingSlug("প্রশ্ন প্রণেতা")).toBe("opening");
  });
});
