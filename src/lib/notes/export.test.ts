import { describe, expect, it } from "vitest";

import { exportNotes, fileName, groupNotes, type ExportNote } from "./export";

const L = { title: "My notes", course: "Course", lesson: "Lesson", updated: "Updated", pinned: "Pinned" };
const notes: ExportNote[] = [
  { body: "First <b>note</b>\nline two", pinned: true, updatedAt: "2026-12-01T00:00:00Z", lessonTitle: "Tenses", moduleTitle: "Verbs", courseTitle: "English" },
  { body: "Second", pinned: false, updatedAt: "2026-12-02T00:00:00Z", lessonTitle: "Tenses", moduleTitle: "Verbs", courseTitle: "English" },
  { body: "Third", pinned: false, updatedAt: "2026-12-03T00:00:00Z", lessonTitle: "Atoms", moduleTitle: "", courseTitle: "Physics" },
];
const date = (iso: string) => iso.slice(0, 10);

describe("notes export", () => {
  it("groups by course then lesson, keeping order", () => {
    const g = groupNotes(notes);
    expect(g.map((x) => x.course)).toEqual(["English", "Physics"]);
    expect(g[0].lessons[0].notes).toHaveLength(2);
  });
  it("text has headings and dates", () => {
    const t = exportNotes(notes, "txt", L, date, "today");
    expect(t).toContain("Course: English");
    expect(t).toContain("[Pinned] First <b>note</b>");
    expect(t).toContain("— Updated: 2026-12-03");
  });
  it("markdown keeps line breaks", () => {
    expect(exportNotes(notes, "md", L, date, "today")).toContain("First <b>note</b>  \nline two");
  });
  it("word escapes HTML and keeps breaks", () => {
    const d = exportNotes(notes, "doc", L, date, "today");
    expect(d).toContain("First &lt;b&gt;note&lt;/b&gt;<br>line two");
    expect(d).toContain("<h2>Physics</h2>");
  });
  it("file names are safe", () => {
    expect(fileName('a/b:c*"d', "txt")).toBe("a b c d.txt");
    expect(fileName("", "doc")).toBe("notes.doc");
  });
});
