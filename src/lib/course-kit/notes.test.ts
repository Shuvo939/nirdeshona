import { describe, expect, it, vi } from "vitest";

import { kitContent } from "@/lib/course-kit/all";
import { KIT_LIST } from "@/lib/course-kit/kit";
import type { StudySheet } from "@/lib/ict/study-sheet";

import { allLessons } from "./content";
import { NOTES_SLUG, notesOf } from "./notes";

vi.mock("server-only", () => ({}));

const sheet: StudySheet = {
  lessons: { "m1/a": { c: 1, u: "One", title: "First", path: "/x/one/a" }, "m1/b": { c: 1, u: "One", title: "Second", path: "/x/one/b" }, "m2/c": { c: 2, u: "Two", title: "Other", path: "/x/two/c" } },
  terms: [{ k: "m1/a", t: "term", e: "", d: "short" }, { k: "m1/b", t: "long", e: "", d: "x".repeat(400) }],
  parts: [
    { k: "m1/a", kind: "keys", title: "", items: ["a1", "a2"] },
    { k: "m1/b", kind: "keys", title: "", items: ["b1"] },
    { k: "m1/b", kind: "formula", title: "f", items: ["V2"] },
    { k: "m2/c", kind: "keys", title: "", items: ["c1"] },
  ],
};

describe("one-page notes", () => {
  it("takes the chapter's own lessons in their order and leaves long definitions out", () => {
    const n = notesOf(sheet, 1);
    expect(n.lessons.map((l) => l.title)).toEqual(["First", "Second"]);
    expect(n.lessons[0]).toMatchObject({ keys: ["a1", "a2"], terms: [{ t: "term" }] });
    expect(n.lessons[1]).toMatchObject({ keys: ["b1"], terms: [], formulas: [{ items: ["V2"] }] });
  });

  it("gives every lesson a line before any gets a second when room is short", () => {
    // Two titles, the formula and two lines more.
    const n = notesOf(sheet, 1, (2 * 1.9 + 2.6 + 2.1) * 8);
    expect(n.lessons.map((l) => l.keys)).toEqual([["a1"], ["b1"]]);
    expect(n.pt).toBe(8);
  });

  it("has something of nearly every lesson in every chapter of every course", async () => {
    for (const { id } of KIT_LIST) {
      const c = await kitContent(id);
      const pieces = await c.sheet();
      const all: StudySheet = { lessons: {}, terms: [], parts: [] };
      for (const { chapter, lesson, key } of allLessons(c)) {
        expect(lesson.slug).not.toBe(NOTES_SLUG);
        all.lessons[key] = { c: chapter.n, u: chapter.title, title: lesson.title, path: "" };
        for (const x of pieces[key]?.terms ?? []) all.terms.push({ k: key, ...x });
        for (const x of pieces[key]?.parts ?? []) all.parts.push({ k: key, ...x });
      }
      for (const u of c.units.filter((x) => x.lessons.length)) {
        const n = notesOf(all, u.n);
        expect(n.lessons.length, `${id} ${u.slug}`).toBeGreaterThanOrEqual(Math.ceil(u.lessons.length * 0.85));
      }
    }
  });
});
