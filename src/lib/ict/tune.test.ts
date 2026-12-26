import { describe, expect, it } from "vitest";

import { buildQuery, changedLines, findKnobs, findPageKnobs, readsInput, sweepValues, turn } from "./tune";

const C = '#include <stdio.h>\n#define MAX 10\nint main() {\n    int i, sum = 0, n = -3;\n    float r = 2.50;\n    // int no = 9;\n    printf("x = 5\\n");\n    for (i = 1; i <= 5; i += 2) {\n        sum = sum + i;\n    }\n    int a[5] = {1, 2, 3};\n    return 0;\n}\n';

describe("tune", () => {
  it("finds a C program's values and leaves strings, comments and arrays alone", () => {
    const k = findKnobs(C, "c");
    expect(k.map((x) => [x.name, x.raw, x.line])).toEqual([["MAX", "10", 2], ["sum", "0", 4], ["n", "-3", 4], ["r", "2.50", 5], ["i-এর শুরু", "1", 8], ["i <=", "5", 8], ["i +=", "2", 8]]);
    for (const x of k) expect(C.slice(x.start, x.end)).toBe(x.raw);
  });
  it("turns one value and finds the same knob again", () => {
    const k = findKnobs(C, "c")[5];
    const next = turn(C, k, 100);
    expect(next).toContain("i <= 100;");
    expect(findKnobs(next, "c").find((x) => x.id === k.id)?.raw).toBe("100");
  });
  it("finds Python values", () => {
    const code = 'n = 5\nname = "7"\nfor i in range(1, 11, n):\n    n += 2\nfor j in range(4):\n    pass\n';
    expect(findKnobs(code, "python").map((x) => [x.name, x.raw])).toEqual([["n", "5"], ["range শুরু", "1"], ["range শেষ", "11"], ["n +=", "2"], ["range শেষ", "4"]]);
  });
  it("finds a page's values", () => {
    const html = '<!-- <table border="9"> -->\n<body bgcolor="yellow">\n<table border="1" width="50%"><td align="center" colspan="2"></table>\n<input type="text" name="a">\n<img src="1.png" width="200">';
    const k = findPageKnobs(html, "html");
    expect(k.map((x) => [x.name, x.kind, x.value])).toEqual([["body bgcolor", "color", "#ffff00"], ["table border", "number", 1], ["table width", "number", 50], ["td align", "choice", "center"], ["td colspan", "number", 2], ["input type", "choice", "text"], ["img width", "number", 200]]);
    for (const x of k) expect(html.slice(x.start, x.end)).toBe(x.raw);
    expect(turn(html, k[2], 80)).toContain('width="80%"');
    expect(findPageKnobs("h1 { color: #f00; padding: 16px }\np { margin: 0 auto; line-height: 1.5em; }", "css").map((x) => [x.name, x.value])).toEqual([["h1 color", "#ff0000"], ["h1 padding", 16], ["p line-height", 1.5]]);
  });
  it("marks changed lines and sees input", () => {
    expect(changedLines("a\nb\nc", "a\nx\nc\nd")).toEqual([false, true, false, true]);
    expect([readsInput('scanf("%d", &n);', "c"), readsInput('printf("scanf(");', "c"), readsInput("n = input()", "python")]).toEqual([true, false, true]);
  });
  it("picks values to try one after another", () => {
    expect(sweepValues(5)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(sweepValues(-3)).toEqual([-10, -9, -8, -7, -6, -5, -4, -3, -2, -1]);
    expect(sweepValues(100)).toEqual([20, 40, 60, 80, 100, 120, 140, 160, 180, 200]);
    expect(sweepValues(2.5, 0.1)[1]).toBe(1);
  });
  it("builds queries", () => {
    const n = (c: string) => c === "marks";
    const q = { table: "student", cols: [], where: [], sort: "", desc: false, distinct: false };
    expect(buildQuery(q, n)).toBe("SELECT *\nFROM student;");
    expect(buildQuery({ ...q, cols: ["name", "marks"], where: [{ col: "marks", op: ">=", value: "80" }, { col: "name", op: "LIKE", value: "র%", and: "OR" }], sort: "marks", desc: true }, n)).toBe("SELECT name, marks\nFROM student\nWHERE marks >= 80\n  OR name LIKE 'র%'\nORDER BY marks DESC;");
    expect(buildQuery({ ...q, where: [{ col: "marks", op: "BETWEEN", value: "60, 80" }, { col: "name", op: "=", value: "O'Neil" }] }, n)).toContain("marks BETWEEN 60 AND 80\n  AND name = 'O''Neil'");
  });
});
