import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";

import { beforeAll, describe, expect, it } from "vitest";

import { CHAPTERS } from "./content";
import { lintC, modernC } from "./c-source";
import { C_SAMPLES } from "./playground";

/*
 * Every C program the course shows runs in the real worker file the browser loads: code blocks,
 * "what does it print" questions (the output must be the stored answer) and the programs in model
 * answers. A program that is meant to fail says so in its caption ("ইচ্ছা করে").
 */
let script: vm.Script;
beforeAll(() => {
  execFileSync(process.execPath, ["scripts/ict/build.mjs"], { stdio: "ignore" });
  script = new vm.Script(readFileSync("public/vendor/ict/c-worker.js", "utf8"));
}, 60_000);

type Result = { ok: boolean; out: string; error?: string };
function run(code: string, input = ""): Result {
  const got: Result[] = [];
  const self: { postMessage: (m: Result & { done?: boolean }) => void } = { postMessage: (m) => m.done && got.push(m) };
  const ctx = vm.createContext({ self, performance, console, msg: { id: 1, code, input, mode: "run" } });
  script.runInContext(ctx);
  try {
    vm.runInContext("self.onmessage({ data: msg })", ctx, { timeout: 1500 });
  } catch (e) {
    return { ok: false, out: "", error: (e as Error).message };
  }
  return got[0] ?? { ok: false, out: "", error: "no result" };
}
const main = (body: string, head = "") => `#include <stdio.h>\n${head}\nint main() {\n${body}\nreturn 0;\n}\n`;
const tidy = (s: string) => s.split("\n").map((l) => l.trimEnd()).join("\n").trim();

describe("the C worker", () => {
  it("follows C where the interpreter did not", () => {
    expect(run(main('printf("%d %d", -7 / 2, -7 % 2);')).out).toBe("-3 -1");
    expect(run(main('int a[4] = {1}; int i; for (i = 0; i < 4; i++) printf("%d ", a[i]);')).out).toBe("1 0 0 0 ");
    expect(run(main('int i; for (i = 1; i < 3; i++) { int a[2] = {i, i * 2}; printf("%d %d,", a[0], a[1]); }')).out).toBe("1 2,2 4,");
    expect(run(main('char n[2][6] = {"ab", "cd"}; printf("%s%s", n[0], n[1]);')).out).toBe("abcd");
    expect(run(main('printf("%d %d", strcmp("abc", "abc"), strcmp("abc", "abd") < 0); puts(""); puts("x");', "#include <string.h>")).out).toBe("0 1\nx\n");
    expect(run(main('char a[9] = "Dhaka"; printf("%s", strrev(a)); printf("%s", strupr(a));', "#include <string.h>")).out).toBe("akahDAKAHD");
  });

  it("runs the forms textbooks use", () => {
    for (const src of ['#include<stdio.h>\n#include<conio.h>\nvoid main()\n{\nprintf("ok");\ngetch();\n}', '#include<stdio.h>\nmain()\n{\nprintf("ok");\n}', '#include<stdio.h>\nint main(void){ printf("ok"); return 0; }']) expect(run(src)).toMatchObject({ ok: true, out: "ok" });
    expect(run('#include <stdio.h>\n#define PI 3.1416\n#define N 2 + 1\nint add(int, int);\nint sum(int a[], int);\nint main() { int x[2] = {4, 5}; printf("PI %.2f %d %d %d", PI, N * 2, add(1, 2), sum(x, 2)); return 0; }\nint add(int a, int b) { return a + b; }\nint sum(int a[], int n) { return a[0] + a[n - 1]; }').out).toBe("PI 3.14 4 3 9");
    // Line numbers stay as the student wrote them.
    expect(modernC("#include <conio.h>\n#define A 1\nvoid main() {\n}").split("\n")).toHaveLength(4);
  });

  it("says plainly what is wrong or not available", () => {
    expect(lintC("const int P = 3;\nint a = P;\nP = 4;")).toContain("লাইন 3");
    expect(lintC("const int P = 3; if (P == 3) { }")).toBeNull();
    expect(lintC('goto end;')).toContain("goto");
    expect(lintC('printf("goto static"); // struct')).toBeNull();
  });
});

describe("every C program in the course", () => {
  for (const ch of CHAPTERS) {
    for (const l of ch.lessons) {
      const codes = l.blocks.flatMap((b) => (b.t === "code" && b.lang === "c" ? [b] : []));
      const predicts = [...l.checks, ...l.blocks.flatMap((b) => (b.t === "q" ? [b.q] : []))].flatMap((q) => (q.kind === "predict" && q.lang === "c" ? [q] : []));
      const fences = l.blocks.flatMap((b) => ("md" in b && b.md ? [...b.md.matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1]) : [])).filter((c) => /\bmain\s*\(/.test(c));
      if (!codes.length && !predicts.length && !fences.length) continue;
      it(`${ch.slug}/${l.slug}`, () => {
        for (const c of codes) {
          const r = run(c.code, c.input);
          expect(`${c.caption}: ${r.ok ? "ok" : (r.error ?? "")}`).toBe(`${c.caption}: ${c.caption?.includes("ইচ্ছা করে") ? (r.error ?? "should fail") : "ok"}`);
        }
        for (const q of predicts) {
          const r = run(q.code);
          expect(r.error ?? "").toBe("");
          expect(tidy(r.out)).toBe(tidy(q.a));
        }
        for (const c of fences) expect(run(c, NUMBERS).error ?? "").toBe("");
      });
    }
    const written = ch.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.t === "written" ? b.items.map((x) => x.a) : [])));
    const answers = [...written, ...(ch.cq ?? []).flatMap((q) => q.answers ?? []), ...(ch.short ?? []).map((s) => s.a)];
    const programs = answers.flatMap((a) => [...a.matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1])).filter((c) => /\bmain\s*\(/.test(c) && !/\bgoto\b/.test(c)); // the worker has no goto
    if (programs.length) it(`${ch.slug}: model answers`, () => programs.forEach((c) => expect(`${c}\n${run(c, NUMBERS).error ?? ""}`).toBe(`${c}\n`)));
  }
});

it("the playground's sample programs", () => {
  const got = Object.fromEntries(C_SAMPLES.flatMap((g) => g.items).map((x) => [x.title, run(x.code, x.input)]));
  for (const [title, r] of Object.entries(got)) expect(`${title}: ${r.error ?? "ok"}`).toBe(`${title}: ok`);
  expect(got["গ.সা.গু."].out).toContain("GCD = 12");
  expect(got["সবচেয়ে বড় সংখ্যা"].out).toContain("max = 60");
  expect(got["ফ্যাক্টোরিয়াল ফাংশন"].out).toContain("5! = 120");
  const c = C_SAMPLES[0].items[0].code;
  expect(run(c, "-40").out).toContain("-40.0 C = -40.0 F");
  expect(run(C_SAMPLES[1].items[1].code, "1900").out).toContain("not leap");
});

it("the creative practice paper: its program prints the sum worked out in the answer", () => {
  const code = readFileSync("content/ict/cq/model-01.txt", "utf8").match(/```c\r?\n([\s\S]*?)```/)![1];
  expect(run(code, "4").out).toContain("Sum = 10");
});

/** Input for programs that read numbers and carry none of their own. */
const NUMBERS = "5 3 7 2 9 4 6 8 1 10";

describe("C of the model papers, the chapter checks and the practicals", () => {
  it.each(["cq-models/m1.txt", "cq-models/m2.txt", "cq-models/m3.txt", "cq-models/m4.txt", "cq-models/m5.txt", "cq-models/check.txt", "practical.txt"])("%s runs", (file) => {
    const codes = [...readFileSync(`content/ict/${file}`, "utf8").replace(/\r\n/g, "\n").matchAll(/```c\n([\s\S]*?)```/g)].map((m) => m[1]);
    expect(codes.length).toBeGreaterThan(0);
    // Enough numbers for each of them, with a 0 for the one that reads until it.
    for (const code of codes) expect(run(code, "5 3 9 4 6 2 0"), code).toMatchObject({ ok: true });
  });
});
