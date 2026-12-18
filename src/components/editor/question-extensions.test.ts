import { MarkdownManager } from "@tiptap/markdown";
import { describe, expect, it } from "vitest";

import { questionExtensions } from "./extensions";

const md = new MarkdownManager({ extensions: questionExtensions() });
const rt = (s: string) => md.serialize(md.parse(s)).trim();

describe("question editor ↔ Markdown", () => {
  it("keeps $…$ maths as single dollars, and reads $$…$$ inside a line", () => {
    expect(rt("যদি $x^2 = 4$ হয়")).toBe("যদি $x^2 = 4$ হয়");
    expect(rt("মান $$\\frac{1}{2}$$ হবে")).toBe("মান $\\frac{1}{2}$ হবে");
  });
  it("keeps display maths", () => {
    expect(rt("আগে\n\n$$\n\\int_0^1 x\\,dx\n$$\n\nপরে")).toContain("$$\n\\int_0^1 x\\,dx\n$$");
  });
  it("keeps blanks as [[n]]", () => {
    const out = rt("বাংলাদেশের জাতীয় পাখি [[1]]। [[2]] আমাদের জাতীয় পশু।");
    expect(out).toBe("বাংলাদেশের জাতীয় পাখি [[1]]। [[2]] আমাদের জাতীয় পশু।");
    expect(JSON.stringify(md.parse("a [[3]] b"))).toContain('"gapSlot"');
  });
  it("keeps chemistry, tables, lists and colours", () => {
    expect(rt("$\\ce{2H2 + O2 -> 2H2O}$")).toBe("$\\ce{2H2 + O2 -> 2H2O}$");
    const out = rt("- এক\n- দুই\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n[লাল](color:red)");
    expect(out).toContain("- এক");
    expect(out).toMatch(/\| A\s*\| B\s*\|/);
    expect(out).toContain("[লাল](color:red)");
  });
});
