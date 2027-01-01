import { describe, expect, it } from "vitest";

import { decodeOutput, encodeInput, encodeSource, lintC, modernC } from "./c-source";

describe("C source transform", () => {
  it("keeps line numbers, and says plainly what cannot be stepped through", () => {
    expect(modernC("#include <conio.h>\n#define A 1\nvoid main() {\n}").split("\n")).toHaveLength(4);
    expect(lintC("const int P = 3;\nint a = P;\nP = 4;")).toContain("লাইন 3");
    expect(lintC("const int P = 3; if (P == 3) { }")).toBeNull();
    expect(lintC("goto end;")).toContain("goto");
    expect(lintC('printf("goto static"); // struct')).toBeNull();
  });
  it("keeps commas and spaces in strings and round-trips Bangla", () => {
    const src = 'printf("a, b — দুটি %ld %.2lf\\n", x, y); // মন্তব্য';
    const out = encodeSource(src);
    expect(out).not.toMatch(/[^\x00-\x7f]/);
    expect(out).toContain("\\x2c\\x20b");
    expect(out).toContain("%d\\x20%.2f");
    expect(out).toContain(", x, y);");
    // What the interpreter would print for the literal, decoded back.
    const literal = out.slice(out.indexOf('"') + 1, out.lastIndexOf('"')).replace(/\\x([0-9a-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    expect(decodeOutput(literal)).toBe("a, b — দুটি %d %.2f\\n");
    expect(decodeOutput(encodeInput("রহিম 25"))).toBe("রহিম 25");
    expect(encodeInput("রহিম").length).toBe(8);
  });
});
