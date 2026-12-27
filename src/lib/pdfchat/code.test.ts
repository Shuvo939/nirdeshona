import { describe, expect, it } from "vitest";

import { codeInside, codeLine, indentCode, tidySpaces } from "./code";
import { layText } from "./layout";
import { chunkPages, readability } from "./rules";

describe("program code on a page", () => {
  it("knows code of the HSC languages from prose", () => {
    for (const l of ["#include <stdio.h>", 'printf("%d", a);', "for (i = 1; i <= n; i++)", "}", "def area(r):", "for i in range(5):", 'print("hi")', "<table border='1'>", "<td>নাম</td>", "SELECT name FROM student", "int main() {", "else:"]) expect(codeLine(l), l).toBe(true);
    for (const l of ["C একটি প্রোগ্রামিং ভাষা;", "For example, a loop repeats work.", "Select the right answer.", "If it rains, we stay home.", "Import and export of goods", "Dhaka: the capital"]) expect(codeLine(l), l).toBe(false);
    expect(codeInside("A cell is small.\nIt has a wall.")).toBe(false);
  });
  it("puts back the spaces a line starts with, from where it stands", () => {
    const at = (text: string, indent: number) => ({ text, x: 50 + indent * 6, end: 50 + (indent + text.length) * 6 });
    const lines = [at("for i in range(3):", 0), at("total = total + i", 4), at("if total > 2:", 4), at("print(total)", 8)];
    expect(indentCode(lines)).toEqual(["for i in range(3):", "    total = total + i", "    if total > 2:", "        print(total)"]);
    expect(indentCode([{ text: "One line of prose", x: 70, end: 160 }, { text: "and its second line", x: 50, end: 150 }])).toEqual(["One line of prose", "and its second line"]);
  });
  it("keeps them through the page's text and its chunks", () => {
    const p = (str: string, x: number, y: number) => ({ str, x, y, w: str.length * 6, h: 10, eol: true, mono: true });
    const { text } = layText([p("while x > 0:", 50, 100), p("x = x - 1", 74, 88), p("print(x)", 50, 76)]);
    expect(text).toBe("while x > 0:\n    x = x - 1\nprint(x)");
    expect(chunkPages([{ page: 1, text: `${text}\n\n` }])[0].text).toBe(text);
    expect(tidySpaces("a   b\n    c  d  ")).toBe("a b\n    c d");
  });
});

describe("other scripts and signs", () => {
  it("a line of Arabic runs from the right", () => {
    expect(layText([{ str: "الحمد", x: 100, y: 50, w: 30, h: 12 }, { str: "لله", x: 78, y: 50, w: 18, h: 12 }]).text).toBe("الحمد لله");
  });
  it("maths signs and French accents are not an old Bangla font", () => {
    expect(readability(`${"The value lies between these limits. ".repeat(3)}5 ± 2, x² × y³, ½ ° ± ± ± ²`)).toBe("ok");
    expect(readability("L'élève étudie la géographie à l'école près de la forêt, où il a été très occupé cet été.")).toBe("ok");
  });
});
