import { describe, expect, it } from "vitest";

import { BUILT_IN, defaultBlocks, localHref, MAX_CUSTOM, normalize, parseSubmitted, tr, youtubeId } from "./blocks";

const notice = (id: string, extra: object = {}) => ({ id, kind: "notice", titleBn: "নোটিশ", ...extra });

describe("homepage blocks", () => {
  it("default list is every built-in section in the original order", () => {
    expect(defaultBlocks().map((b) => b.kind)).toEqual([...BUILT_IN]);
    expect(normalize(null)).toEqual(defaultBlocks());
  });

  it("keeps the saved order and hidden flags, and adds back every missing built-in", () => {
    const out = normalize([{ id: "cta", kind: "cta" }, { id: "stats", kind: "stats", hidden: true }]);
    expect(out.find((b) => b.kind === "stats")).toMatchObject({ hidden: true });
    expect(out.findIndex((b) => b.kind === "cta")).toBeLessThan(out.findIndex((b) => b.kind === "stats"));
    expect(out.map((b) => b.kind).sort()).toEqual([...BUILT_IN].sort());
  });

  it("puts a new built-in after its default neighbour in a layout saved before it existed", () => {
    const saved = ["stats", "pillars", "exams", "courses", "latest", "docs", "services", "cta"].map((kind) => ({ id: kind, kind }));
    saved.reverse(); // an admin's own order
    const kinds = normalize([notice("n1"), ...saved]).map((b) => b.kind);
    expect(kinds.indexOf("circulars")).toBe(kinds.indexOf("exams") + 1);
    expect(kinds.indexOf("community")).toBe(kinds.indexOf("latest") + 1);
    expect(kinds.indexOf("tools")).toBe(kinds.indexOf("community") + 1);
    expect(kinds.indexOf("faq")).toBe(kinds.indexOf("services") + 1);
    expect(kinds[0]).toBe("notice");
  });

  it("reads YouTube links and refuses others", () => {
    expect(youtubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ?si=x")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://m.youtube.com/shorts/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("javascript:alert(1)")).toBeNull();
    expect(youtubeId("https://youtube.com/watch?v=short")).toBeNull();
    expect(parseSubmitted([{ id: "v1", kind: "video", url: "https://vimeo.com/1" }])).toHaveProperty("error");
    expect(parseSubmitted([{ id: "v1", kind: "video", url: "https://youtu.be/dQw4w9WgXcQ" }])).toHaveProperty("blocks");
  });

  it("needs a name and words for each testimonial", () => {
    expect(parseSubmitted([{ id: "t1", kind: "testimonials", items: [] }])).toHaveProperty("error");
    expect(parseSubmitted([{ id: "t1", kind: "testimonials", items: [{ name: "রিয়া", textBn: "" }] }])).toEqual({ error: "Block 1, testimonial 1: a name and the words are required." });
    const ok = parseSubmitted([{ id: "t1", kind: "testimonials", items: [{ name: "রিয়া", roleBn: "এইচএসসি", textBn: "খুব কাজে লেগেছে।" }] }]);
    expect(ok).toHaveProperty("blocks");
  });

  it("drops junk, duplicate built-ins and duplicate ids", () => {
    const out = normalize([{ kind: "nope" }, { id: "x", kind: "stats" }, { id: "stats", kind: "stats" }, notice("n1"), notice("n1"), "str"]);
    expect(out.filter((b) => b.kind === "stats")).toHaveLength(1);
    expect(out.filter((b) => b.kind === "notice")).toHaveLength(1);
    expect(out[0]).toMatchObject({ id: "stats" }); // a built-in's id is always its kind
  });

  it("caps added blocks", () => {
    const many = Array.from({ length: MAX_CUSTOM + 3 }, (_, i) => notice(`n${i}`));
    expect(normalize(many).filter((b) => b.kind === "notice")).toHaveLength(MAX_CUSTOM);
  });

  it("refuses unsafe links and empty blocks when an admin saves", () => {
    expect(parseSubmitted([notice("n1", { labelEn: "Go", href: "javascript:alert(1)" })])).toHaveProperty("error");
    expect(parseSubmitted([notice("n1", { labelEn: "Go", href: "//evil.example" })])).toHaveProperty("error");
    expect(parseSubmitted([notice("n1", { labelEn: "Go" })])).toEqual({ error: "Block 1: the button needs a link." });
    expect(parseSubmitted([{ id: "n2", kind: "notice" }])).toHaveProperty("error");
    expect(parseSubmitted([{ id: "l1", kind: "links", items: [{ labelEn: "", href: "/x" }] }])).toHaveProperty("error");
    const ok = parseSubmitted([notice("n1", { labelEn: "Go", href: "/exams" }), { id: "l1", kind: "links", items: [{ labelBn: "এ", href: "https://example.com" }, { labelBn: "", labelEn: "", href: "" }] }]);
    expect(ok).toHaveProperty("blocks");
    if ("blocks" in ok) expect(ok.blocks.find((b) => b.kind === "links")).toMatchObject({ items: [{ href: "https://example.com" }] });
  });

  it("picks the page's language with a fallback, and prefixes site paths", () => {
    expect(tr("বাংলা", "English", "en")).toBe("English");
    expect(tr("বাংলা", "", "en")).toBe("বাংলা");
    expect(localHref("/exams", "bn")).toBe("/bn/exams");
    expect(localHref("/", "en")).toBe("/en");
    expect(localHref("https://x.org", "bn")).toBe("https://x.org");
  });
});
