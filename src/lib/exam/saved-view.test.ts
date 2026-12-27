import { describe, expect, it } from "vitest";

import { answerText, find, grouped, type SavedItem } from "./saved-view";

const q = (id: string, o: Partial<SavedItem> = {}): SavedItem => ({ id, type: "mcq_single", language: "bn", stem: `প্রশ্ন ${id}`, parent: null, explanation: null, savedAt: "2026-12-01", options: null, answer: null, note: null, folderId: null, difficulty: "easy", subjectId: "s1", subject: "ICT", chapterId: "c1", chapter: "অধ্যায় ১", wrong: false, again: false, mastered: false, ...o });
const all = { text: "", filter: "all", subject: "", folder: "" } as const;
const ids = (x: SavedItem[]) => x.map((i) => i.id);

describe("saved questions", () => {
  const list = [q("a", { wrong: true, folderId: "f" }), q("b", { wrong: true, mastered: true, again: true }), q("c", { note: "সূত্রটা মনে রাখো", subjectId: null, subject: null, chapterId: null, chapter: null }), q("d", { chapterId: "c10", chapter: "অধ্যায় ১০" }), q("e", { chapterId: "c2", chapter: "অধ্যায় ২", options: [{ text: "ঢাকা", correct: true }] })];

  it("filters by what happened to them", () => {
    expect(ids(find(list, { ...all, filter: "wrong" }))).toEqual(["a"]); // mastered since: no longer a mistake
    expect(ids(find(list, { ...all, filter: "never" }))).toEqual(["a", "c", "d", "e"]);
    expect(ids(find(list, { ...all, filter: "mastered" }))).toEqual(["b"]);
    expect(ids(find(list, { ...all, folder: "f" }))).toEqual(["a"]);
    expect(ids(find(list, { ...all, folder: "none" }))).toEqual(["b", "c", "d", "e"]);
  });
  it("finds words in notes, options and chapters", () => {
    expect(ids(find(list, { ...all, text: "মনে সূত্রটা" }))).toEqual(["c"]);
    expect(ids(find(list, { ...all, text: "ঢাকা" }))).toEqual(["e"]);
  });
  it("groups by subject and chapter, in chapter order, the nameless last", () => {
    const g = grouped(list);
    expect(g.map((x) => x.subject)).toEqual(["ICT", null]);
    expect(g[0].chapters.map((c) => c.key)).toEqual(["c1", "c2", "c10"]);
  });
  it("writes true and false in the reader's words", () => {
    expect(answerText(q("x", { type: "true_false", options: [{ text: "true", correct: false }, { text: "false", correct: true }] }), { true: "সত্য", false: "মিথ্যা" })).toBe("মিথ্যা");
  });
});
