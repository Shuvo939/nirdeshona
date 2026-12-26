/*
 * The kinds of test the HSC ICT course offers. Every test is drawn from the question bank and graded
 * by the exam engine on the server (answers never reach the browser before submitting).
 * The HSC board MCQ part is 25 marks in 25 minutes, so the full model test follows that.
 */

export type IctTestKind = "chapter" | "chapter-quick" | "model" | "model-long" | "mistakes" | "unseen" | "board" | "chapter-board";

export const ICT_TESTS: Record<IctTestKind, { count: number; minutes: number | null; scope: "chapter" | "all"; source: "all" | "mistakes" | "unseen" | "board" }> = {
  // One chapter: board-style length.
  chapter: { count: 25, minutes: 25, scope: "chapter", source: "all" },
  // One chapter, a quick check without a clock.
  "chapter-quick": { count: 10, minutes: null, scope: "chapter", source: "all" },
  // The whole syllabus, as in the board's MCQ part.
  model: { count: 25, minutes: 25, scope: "all", source: "all" },
  // A longer full-syllabus test for revision.
  "model-long": { count: 50, minutes: 50, scope: "all", source: "all" },
  // Questions the learner answered wrong before.
  mistakes: { count: 15, minutes: null, scope: "all", source: "mistakes" },
  // Questions the learner hasn't seen yet.
  unseen: { count: 20, minutes: 20, scope: "all", source: "unseen" },
  // Only real board questions, from the whole syllabus or one chapter.
  board: { count: 25, minutes: 25, scope: "all", source: "board" },
  "chapter-board": { count: 25, minutes: 25, scope: "chapter", source: "board" },
};

export const isIctTestKind = (k: string): k is IctTestKind => k in ICT_TESTS;
