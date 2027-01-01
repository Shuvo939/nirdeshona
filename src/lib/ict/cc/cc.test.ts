import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { makeC } from "./cc";

const run1 = makeC(new WebAssembly.Module(readFileSync("scripts/ict/xcc/cc.wasm")), JSON.parse(readFileSync("scripts/ict/xcc/usr.json", "utf8")), readFileSync("scripts/ict/xcc/rt.c", "utf8"));
const run = (code: string, input = "", o = {}) => run1([{ name: "main.c", code }], input, o);
const IO = "#include <stdio.h>\n";

describe("the C compiler in the browser", () => {
  it("runs what the interpreter could not: struct, pointers, malloc, static, files", () => {
    expect(run(`${IO}#include <stdlib.h>\nstruct s { char n[20]; float g; };\nint next() { static int c = 0; return ++c; }\nint main() { struct s *p = malloc(2 * sizeof(struct s)); scanf("%s%f", p[1].n, &p[1].g); next(); printf("%s %.2f %d", p[1].n, p[1].g, next()); free(p); return 0; }`, "দিশা 4.5")).toMatchObject({ ok: true, out: "দিশা 4.50 2" });
    expect(run(`${IO}int main() { FILE *f = fopen("a.txt", "w"); int x; fprintf(f, "%d", 42); fclose(f); f = fopen("a.txt", "r"); fscanf(f, "%d", &x); printf("%d", x); return 0; }`).out).toBe("42");
  });
  it("reads the old textbook forms", () => {
    for (const src of ['#include<stdio.h>\n#include<conio.h>\nvoid main()\n{\nclrscr();\nprintf("ok");\ngetch();\n}', '#include<stdio.h>\nmain()\n{\nprintf("ok");\n}']) expect(run(src)).toMatchObject({ ok: true, out: "ok" });
    expect(run(`${IO}#include <string.h>\nint main() { char a[20]; gets(a); printf("%s ", strrev(a)); puts(strupr(a)); printf("%d", strcmpi("AB", "ab")); return 0; }`, "dhaka city\n").out).toBe("ytic akahd YTIC AKAHD\n0");
  });
  it("goes back with goto", () => {
    expect(run(`${IO}int main() { int i = 1; again: printf("%d ", i); i++; if (i <= 5) goto again; return 0; }`).out).toBe("1 2 3 4 5 ");
    expect(run(`${IO}int main() {\n int i = 1, j;\n row:\n  j = 1;\n  col:\n   printf("%d", j);\n   j++;\n   if (j <= i) goto col;\n  printf("\\n");\n  i++;\n  if (i <= 3) goto row;\n goto end;\n printf("no");\n end: return 0; }`).out).toBe("1\n12\n123\n");
    expect(run(`${IO}int main() { int n = 3; switch (n) { case 3: printf("three"); break; default: printf("other"); } return n > 2 ? 0 : 1; }`).out).toBe("three");
  });
  it("says where a mistake is, in Bangla", () => {
    expect(run(`${IO}int main() {\n  int a = 5\n  printf("x");\n}`)).toMatchObject({ ok: false, errors: [{ line: 3, text: "শেষে ; বাদ পড়েছে।" }] });
    expect(run('int main() {\n printf("x");\n}').error).toContain("#include <stdio.h>");
    expect(run(`${IO}int main() {\n pritnf("x");\n}`).error).toContain("'printf' লিখতে চেয়েছিলে");
    expect(run(`${IO}int main() {\n int a = b + 1;\n}`).error).toBe("লাইন 3: 'b' ঘোষণা করা হয়নি। ব্যবহারের আগে টাইপসহ ঘোষণা করো (যেমন int b;) বা বানান মেলাও।");
    expect(run("const int P = 3;\nint main() {\nP = 4;\nreturn 0;}").error).toContain("লাইন 3: এটি ধ্রুবক");
    expect(run(`${IO}int add(int, int);\nint main() { return add(1, 2); }`).error).toContain("add()");
  });
  it("keeps what was printed before a stop, and says why it stopped", () => {
    expect(run(`${IO}int main() { int a = 0; printf("abc"); printf("%d", 5 / a); return 0; }`)).toMatchObject({ ok: false, out: "abc", error: expect.stringContaining("শূন্য দিয়ে ভাগ") });
    expect(run(`${IO}int f(int n) { return f(n + 1) + 1; }\nint main() { printf("%d", f(1)); return 0; }`).error).toContain("রানটাইম এরর");
  });
  it("asks for input when the program waits, and runs the same again with it", () => {
    const code = `${IO}#include <stdlib.h>\n#include <time.h>\nint main() { int a, b; srand(time(0)); printf("%d:", rand() % 100); scanf("%d", &a); printf("b? "); scanf("%d", &b); printf("%d", a + b); return 0; }`;
    const first = run(code, "", { ask: true, now: 5_000 });
    expect(first.wants).toBe(true);
    const second = run(code, "4\n", { ask: true, now: 5_000 });
    expect(second).toMatchObject({ wants: true, out: `${first.out}b? ` });
    expect(run(code, "4\n5\n", { ask: true, now: 5_000 })).toMatchObject({ ok: true, out: `${second.out}9` });
  });
  it("has limits: output and memory", () => {
    expect(run(`${IO}int main() { while (1) printf("x"); }`).error).toContain("আউটপুট");
    expect(run(`${IO}#include <stdlib.h>\nint main() { int n = 0; while (malloc(1024 * 1024)) printf("%d\\n", ++n); return 0; }`)).toMatchObject({ ok: false, error: "রানটাইম এরর: মেমরির সীমা শেষ।", out: expect.stringContaining("\n50\n") });
  });
  it("builds a program of several files", () => {
    expect(run1([{ name: "main.c", code: `${IO}#include "sum.h"\nint main() { printf("%d", sum(2, 3)); return 0; }` }, { name: "sum.h", code: "int sum(int, int);" }, { name: "sum.c", code: '#include "sum.h"\nint sum(int a, int b) { return a + b; }' }], "").out).toBe("5");
  });
});
