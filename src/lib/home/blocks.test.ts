import { describe, expect, it } from "vitest";

import { BUILT_IN, defaultBlocks, localHref, MAX_CUSTOM, normalize, parseSubmitted, tr } from "./blocks";

const notice = (id: string, extra: object = {}) => ({ id, kind: "notice", titleBn: "নোটিশ", ...extra });

describe("homepage blocks", () => {
  it("default list is every built-in section in the original order", () => {
    expect(defaultBlocks().map((b) => b.kind)).toEqual([...BUILT_IN]);
    expect(normalize(null)).toEqual(defaultBlocks());
  });

  it("keeps the saved order and hidden flags, and adds back missing built-ins at the end", () => {
    const out = normalize([{ id: "cta", kind: "cta" }, { id: "stats", kind: "stats", hidden: true }]);
    expect(out.slice(0, 2)).toMatchObject([{ kind: "cta", hidden: false }, { kind: "stats", hidden: true }]);
    expect(out.map((b) => b.kind).sort()).toEqual([...BUILT_IN].sort());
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
