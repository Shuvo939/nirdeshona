import { describe, expect, it } from "vitest";

import { canApply, canEditPost, canWrite, cleanSourceUrl, freeSlug, publishesDirectly, sourceLabel, statusOnSubmit } from "./rules";

const member = { id: "m", role: "student" as const, writerSince: null };
const writer = { id: "w", role: "student" as const, writerSince: new Date("2026-12-01") };
const teacher = { id: "t", role: "teacher" as const, writerSince: null };
const editor = { id: "e", role: "editor" as const, writerSince: null };

describe("who may write", () => {
  it("needs an approved application below editor", () => {
    expect(canWrite(member)).toBe(false);
    expect(canWrite(teacher)).toBe(false);
    expect(canWrite(writer)).toBe(true);
    expect(canWrite(editor)).toBe(true);
    expect(canWrite(null)).toBe(false);
  });

  it("staff publish directly, writers go to review", () => {
    expect(publishesDirectly(editor)).toBe(true);
    expect(statusOnSubmit(editor)).toBe("published");
    expect(statusOnSubmit(writer)).toBe("review");
    expect(statusOnSubmit({ role: "admin", writerSince: null })).toBe("published");
  });
});

describe("applying", () => {
  it("only members without a waiting application", () => {
    expect(canApply(member, null)).toBe(true);
    expect(canApply(member, { status: "pending" })).toBe(false);
    expect(canApply(member, { status: "rejected" })).toBe(true);
    expect(canApply(writer, null)).toBe(false);
    expect(canApply(editor, null)).toBe(false);
    expect(canApply(null, null)).toBe(false);
  });
});

describe("editing a post", () => {
  it("writers edit their own drafts and posts in review only", () => {
    expect(canEditPost(writer, { authorId: "w", status: "draft" })).toBe(true);
    expect(canEditPost(writer, { authorId: "w", status: "review" })).toBe(true);
    expect(canEditPost(writer, { authorId: "w", status: "published" })).toBe(false);
    expect(canEditPost(writer, { authorId: "w", status: "archived" })).toBe(false);
    expect(canEditPost(writer, { authorId: "someone", status: "draft" })).toBe(false);
  });

  it("editors edit any post", () => {
    expect(canEditPost(editor, { authorId: "w", status: "published" })).toBe(true);
  });
});

describe("sources", () => {
  it("keeps only http(s) links", () => {
    expect(cleanSourceUrl("https://www.facebook.com/x/posts/1")).toBe("https://www.facebook.com/x/posts/1");
    expect(cleanSourceUrl("  ")).toBeNull();
    expect(cleanSourceUrl("javascript:alert(1)")).toBeNull();
    expect(cleanSourceUrl("not a url")).toBeNull();
  });

  it("labels a source by name or host", () => {
    expect(sourceLabel("লেখকের ফেসবুক", "https://facebook.com/a")).toBe("লেখকের ফেসবুক");
    expect(sourceLabel(null, "https://www.facebook.com/a")).toBe("facebook.com");
    expect(sourceLabel(null, "https://m.facebook.com/a")).toBe("facebook.com");
    expect(sourceLabel(null, null)).toBeNull();
  });
});

describe("free slugs", () => {
  it("appends a number when taken", () => {
    expect(freeSlug("post", [])).toBe("post");
    expect(freeSlug("post", ["post"])).toBe("post-2");
    expect(freeSlug("post", ["post", "post-2"])).toBe("post-3");
  });
});
