import { describe, expect, it } from "vitest";

import { CHAPTERS } from "./content";
import { hintsC, readPython } from "./hints";
import { codeOf, samplesOf } from "./samples-file";

const main = (body: string) => `#include <stdio.h>\nint main() {\n${body}\nreturn 0;\n}`;
const texts = (body: string) => hintsC(main(body)).map((h) => `${h.line} ${h.text}`);

describe("notes beside C code", () => {
  it("finds what C lets pass", () => {
    expect(texts('int a;\nscanf("%d", a);')).toEqual(["4 scanf-এ a-এর আগে & লাগবে: &a"]);
    expect(texts('float f = 2.5;\nprintf("%d", f);')[0]).toContain("%f");
    expect(texts('int a = 1;\nprintf("%d %d", a);')[0]).toContain("২টি");
    expect(texts("int a = 1;\nif (a = 2) a++;")[0]).toContain("==");
    expect(texts('int i;\nfor (i = 0; i < 3; i++);\n{ printf("x"); }')[0]).toContain("; আছে");
    expect(texts('double d;\nscanf("%f", &d);')[0]).toContain("%lf");
  });
  it("is quiet about good code", () => {
    expect(texts('char n[9]; int a[3], i = 0, *p = a;\nscanf("%s", n);\nscanf("%d", &a[i]);\nscanf("%d", p);\nprintf("%s %5.2f %% %*d\\n", n, 2.0, 3, i);\ndo { i++; } while (i < 3);\nif (i == 3 && a[0] >= 1) i = 0;\nwhile ((i = getchar()) != 10);')).toEqual([]);
  });
  it("says nothing wrong about the programs the course teaches with", () => {
    const codes = [...samplesOf("c").flatMap((x) => codeOf(x).map((f) => f.code)), ...CHAPTERS.flatMap((c) => c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "code" && b.lang === "c" && !/ইচ্ছা করে|ভুল/.test(b.caption ?? "") ? [b.code] : []))))];
    expect(codes.length).toBeGreaterThan(40);
    for (const c of codes) expect(hintsC(c).map((h) => `${h.line} ${h.text}\n${c}`)).toEqual([]);
  });
});

it("Python's messages in Bangla, with the line", () => {
  const r = readPython('File "main.py", line 3, in <module>\nNameError: name \'x\' is not defined');
  expect(r.errors[0]).toMatchObject({ line: 3 });
  expect(r.text).toContain("'x' নামে কিছু নেই");
  expect(readPython('File "main.py", line 1\n    print "a"\n    ^^^^^^^^^\nSyntaxError: Missing parentheses in call to \'print\'. Did you mean print(...)?').text).toContain("print(...)");
});
