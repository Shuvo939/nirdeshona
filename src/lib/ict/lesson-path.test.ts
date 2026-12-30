import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { CHAPTERS, rowKey } from "./content";
import { CHAPTER_SLUGS, lessonPathOf } from "./lesson-path";
import { ictLessonPath, RENAMED } from "./renamed";

describe("lesson paths in the browser", () => {
  it("knows the chapters' addresses", () => {
    expect(CHAPTERS.map((c) => c.slug)).toEqual([...CHAPTER_SLUGS]);
    expect(lessonPathOf("ch2/bandwidth")).toBe("/ict/communication-networking/bandwidth");
    expect(lessonPathOf(null)).toBe("/ict");
  });

  it("knows where every row's lesson is now, renamed ones too", () => {
    for (const c of CHAPTERS) for (const l of c.lessons) expect(ictLessonPath(rowKey(c, l))).toBe(`/ict/${c.slug}/${l.slug}`);
    expect(Object.keys(RENAMED).sort()).toEqual(CHAPTERS.flatMap((c) => c.lessons.flatMap((l) => (l.row && l.row !== l.slug ? [rowKey(c, l)] : []))).sort());
    expect(ictLessonPath("m5/base-form")).toBeNull();
  });

  // Once a client file imported course-rows, and every course page carried all six chapters (2.6 MB of source).
  it("no browser component imports the course's content or the whole dictionary", () => {
    const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : f.endsWith(".tsx") || f.endsWith(".ts") ? [join(d, f)] : []));
    const bad = walk("src/components").filter((f) => {
      const s = readFileSync(f, "utf8");
      return /^\s*["']use client/.test(s) && /^import (?!type)[^;]*from "@\/(lib\/ict\/(content(\/index)?|course-rows)|lib\/courses\/builtin|lib\/i18n\/dict)"/m.test(s);
    });
    expect(bad).toEqual([]);
  });
});
