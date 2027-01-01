import { describe, expect, it } from "vitest";

import { codeOf, inputOf, samplesOf } from "./samples-file";
import { KINDS } from "./studio";
import { findSamples } from "./samples";

/* C and SQL samples run in c-run.test.ts and sql-run.test.ts. */
describe("the studio's sample files", () => {
  it.each(KINDS.map((k) => [k] as const))("%s: each has a title in both languages, something to try and its own id", (kind) => {
    const all = samplesOf(kind);
    expect(all.length).toBeGreaterThan(8);
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length);
    for (const s of all) {
      expect(s.ask, s.title).not.toBe("");
      expect(s.group, s.title).not.toBe("");
      expect(s.titleEn, s.title).toMatch(/^[\x20-\x7e]+$/);
      expect(codeOf(s).length, s.title).toBeGreaterThan(0);
    }
  });
  it("reads files, input and search words", () => {
    const c = samplesOf("c");
    const many = c.find((s) => s.titleEn === "A program of several files")!;
    expect(many.files.map((f) => f.name)).toEqual(["main.c", "area.h", "area.c", "input.txt"]);
    expect(inputOf(many)).toBe("6 4");
    expect(findSamples(c, "gcd lcm").length).toBeGreaterThan(0);
    expect(findSamples(c, "zzzz")).toEqual([]);
  });
  it("JavaScript samples run", () => {
    for (const s of samplesOf("js")) {
      const lines = inputOf(s).split("\n");
      const said: unknown[] = [];
      const run = new Function("prompt", "console", "setInterval", "setTimeout", codeOf(s)[0].code) as (...a: unknown[]) => void;
      run(() => lines.shift() ?? null, { log: (...a: unknown[]) => said.push(a) }, () => 1, () => 1);
      if (s.titleEn !== "Countdown") expect(said.length, s.title).toBeGreaterThan(0);
    }
  });
  it("web samples link only files they bring", () => {
    for (const s of samplesOf("web")) {
      const names = s.files.map((f) => f.name);
      for (const f of s.files) for (const m of f.code.matchAll(/(?:href|src)="([\w-]+\.(?:html|css|js))"/g)) expect(names, `${s.title}: ${m[1]}`).toContain(m[1]);
    }
  });
});
