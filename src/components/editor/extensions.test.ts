import { MarkdownManager } from "@tiptap/markdown";
import { describe, expect, it } from "vitest";

import { editorExtensions, tidyMarkdown } from "./extensions";

const md = new MarkdownManager({ extensions: editorExtensions() });
const roundTrip = (s: string) => md.serialize(md.parse(s)).trim();

describe("rich editor ↔ Markdown", () => {
  it("keeps headings, emphasis, links and lists", () => {
    const src = "## শিরোনাম\n\nএকটি **গাঢ়** ও *বাঁকা* লেখা, [লিংক](https://nirdeshona.com)।\n\n- এক\n- দুই\n\n1. প্রথম\n2. দ্বিতীয়";
    const out = roundTrip(src);
    expect(out).toContain("## শিরোনাম");
    expect(out).toContain("**গাঢ়**");
    expect(out).toMatch(/[*_]বাঁকা[*_]/);
    expect(out).toContain("[লিংক](https://nirdeshona.com)");
    expect(out).toContain("- এক");
    expect(out).toContain("2. দ্বিতীয়");
  });

  it("keeps exercise embeds as their own line", () => {
    const out = roundTrip("আগে\n\n::exercise[bn-quiz-1]\n\nপরে");
    expect(out).toContain("\n::exercise[bn-quiz-1]\n");
    expect(md.parse("::exercise[x_1]").content?.[0]?.type).toBe("exerciseEmbed");
  });

  it("keeps quiz embeds as their own line", () => {
    const out = roundTrip("আগে\n\n::quiz[bcs-practice-1]\n\nপরে");
    expect(out).toContain("\n::quiz[bcs-practice-1]\n");
    expect(md.parse("::quiz[বাংলা-কুইজ]").content?.[0]?.type).toBe("quizEmbed");
  });

  it("keeps image R2 keys, not URLs", () => {
    expect(roundTrip("![ছবি](articles/2026/a.webp)")).toContain("![ছবি](articles/2026/a.webp)");
  });

  it("keeps tables, task lists, quotes, code and rules", () => {
    const src = "| A | B |\n| --- | --- |\n| 1 | 2 |\n\n- [ ] কাজ\n- [x] শেষ\n\n> উক্তি\n\n```\ncode\n```\n\n---";
    const out = roundTrip(src);
    expect(out).toMatch(/\| A\s*\| B\s*\|/);
    expect(out).toContain("- [ ] কাজ");
    expect(out).toContain("- [x] শেষ");
    expect(out).toContain("> উক্তি");
    expect(out).toContain("```\ncode\n```");
    expect(out).toContain("---");
  });

  it("keeps text colours and highlights from the palette", () => {
    const out = roundTrip("আগে [লাল **গাঢ়**](color:red) মাঝে [হলুদ](mark:yellow) পরে [ভুল](color:neon)।\n\n###### ছোট");
    expect(out).toContain("[লাল **গাঢ়**](color:red)");
    expect(out).toContain("[হলুদ](mark:yellow)");
    expect(out).toContain("###### ছোট");
    const p = md.parse("[x](color:blue)").content?.[0]?.content?.[0];
    expect(p?.marks?.[0]?.type).toBe("ndColor");
  });

  it("is stable: a second round trip changes nothing", () => {
    const once = roundTrip("## H\n\nText **b**\n\n- a\n- b\n\n::exercise[q]\n\n| x | y |\n| --- | --- |\n| 1 | 2 |");
    expect(roundTrip(once)).toBe(once);
  });

  it("keeps maths, inline and as a block", () => {
    const out = roundTrip("বেগ $$v=u+at$$ হয়।\n\n$$\n\\frac{a}{b}\n$$\n\nশেষ");
    expect(out).toContain("$$v=u+at$$");
    expect(out).toContain("$$\n\\frac{a}{b}\n$$");
    expect(md.parse("$$\n\\ce{H2O}\n$$").content?.[0]?.type).toBe("mathBlock");
  });

  it("keeps line breaks and paragraphs inside table cells", () => {
    const parsed = md.parse("| H |\n| --- |\n| এক<br>দুই |");
    const cell = parsed.content?.[0]?.content?.[1]?.content?.[0]?.content?.[0]?.content;
    expect(cell?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
    expect(md.serialize(parsed)).toContain("| এক<br>দুই |");
    // Two paragraphs in one cell are one row too.
    const two = { type: "doc", content: [{ type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "H" }] }] }] }, { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "ক" }] }, { type: "paragraph", content: [{ type: "text", text: "খ" }] }] }] }] }] };
    expect(md.serialize(two as never)).toContain("| ক<br>খ |");
    // <br> outside a table is a line break too (it used to vanish with its line).
    expect(roundTrip("এক<br>দুই")).toMatch(/এক\s*\n\s*দুই|এক<br>দুই/);
  });

  it("allows only text and pictures in table cells", () => {
    const cell = editorExtensions().find((e) => e.name === "tableCell");
    expect((cell?.config as { content?: string }).content).toBe("(paragraph | image)+");
  });

  it("always leaves an empty line around a table", () => {
    expect(tidyMarkdown("আগে\n| A |\n| --- |\n| 1 |\nপরে")).toBe("আগে\n\n| A |\n| --- |\n| 1 |\n\nপরে");
    expect(tidyMarkdown("```\nx\n| a |\n| - |\n```")).toBe("```\nx\n| a |\n| - |\n```"); // code untouched
    expect(tidyMarkdown("a | b is not a table")).toBe("a | b is not a table");
  });
});
