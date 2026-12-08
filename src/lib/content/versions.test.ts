import { describe, expect, it } from "vitest";

import { contentHash, hreflangs, pickVersion, planPostLinks, type VersionRow } from "./versions";

const row = (id: string, locale: string, translationOf: string | null = null, postId: string | null = null): VersionRow => ({ id, locale, translationOf, postId });

describe("planPostLinks", () => {
  it("makes each original its own post and links explicit translations to it", () => {
    const plan = planPostLinks([row("a", "bn"), row("b", "en", "a"), row("c", "bn")]);
    expect(plan.newPosts).toEqual([
      { id: "a", originalLocale: "bn" },
      { id: "c", originalLocale: "bn" },
    ]);
    expect(plan.links).toContainEqual({ articleId: "b", postId: "a", translationStatus: "human" });
    expect(plan.links).toContainEqual({ articleId: "a", postId: "a", translationStatus: "original" });
    expect(plan.conflicts).toEqual([]);
  });

  it("never guesses: same-slug or unlinked articles in two languages stay separate posts", () => {
    const plan = planPostLinks([row("a", "bn"), row("b", "en")]);
    expect(plan.newPosts.map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("reports chains, same-language links and duplicate languages instead of linking", () => {
    const plan = planPostLinks([row("a", "bn"), row("b", "en", "a"), row("c", "bn", "b"), row("d", "bn", "a"), row("e", "en", "a")]);
    const reasons = Object.fromEntries(plan.conflicts.map((c) => [c.articleId, c.reason]));
    expect(reasons).toEqual({ c: "chain", d: "same_language", e: "duplicate_language" });
    expect(plan.links.map((l) => l.articleId).sort()).toEqual(["a", "b"]);
  });

  it("is idempotent: already-linked rows plan nothing", () => {
    const plan = planPostLinks([row("a", "bn", null, "a"), row("b", "en", "a", "a")], ["a"]);
    expect(plan).toEqual({ newPosts: [], links: [], conflicts: [], alreadyLinked: 2 });
  });

  it("links a new translation to an original that already has a post", () => {
    const plan = planPostLinks([row("a", "bn", null, "a"), row("b", "en", "a")], ["a"]);
    expect(plan.links).toEqual([{ articleId: "b", postId: "a", translationStatus: "human" }]);
    expect(plan.newPosts).toEqual([]);
  });

  it("keeps a row whose original is gone as its own post, and reports it", () => {
    const plan = planPostLinks([row("b", "en", "zzz")]);
    expect(plan.newPosts).toEqual([{ id: "b", originalLocale: "en" }]);
    expect(plan.conflicts[0]?.reason).toBe("missing_original");
  });
});

describe("contentHash", () => {
  it("is stable across line endings and outer whitespace, and changes with the text", async () => {
    expect(await contentHash("T", "a\r\nb ")).toBe(await contentHash(" T", "a\nb"));
    expect(await contentHash("T", "a")).not.toBe(await contentHash("T", "b"));
  });
});

describe("hreflangs / pickVersion", () => {
  const v = [
    { locale: "bn", url: "/bn/x" },
    { locale: "en", url: "/en/y" },
  ];
  it("emits nothing for a single version", () => expect(hreflangs([v[0]], "bn")).toBeNull());
  it("maps both versions and x-default to the original", () => {
    expect(hreflangs(v, "en")).toEqual({ bn: "/bn/x", en: "/en/y", "x-default": "/en/y" });
  });
  it("falls back to the original language, then any version", () => {
    expect(pickVersion(v, "en", "bn")?.url).toBe("/en/y");
    expect(pickVersion([v[0]], "en", "bn")?.url).toBe("/bn/x");
  });
});
