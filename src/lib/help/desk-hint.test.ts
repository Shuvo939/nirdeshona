import { describe, expect, it } from "vitest";

import { deskOf } from "@/lib/study/tools";

import { deskHints } from "./desk-hint";

describe("which tool fits what is being written", () => {
  it("knows the tools by what people call them", () => {
    expect(deskHints("আমার জন্য একটা রুটিন বানিয়ে দাও")).toEqual(["planner"]);
    expect(deskHints("এই নোট থেকে কুইজ বানাও")).toEqual(["quiz"]);
    expect(deskHints("আমার সৃজনশীল উত্তরটা যাচাই করো")).toEqual(["writing"]);
    expect(deskHints("আমি কোন অধ্যায়ে দুর্বল?")).toEqual(["coach"]);
    expect(deskHints("make a quiz from my notes")).toEqual(["quiz"]);
    expect(deskHints("can you read a PDF?")).toEqual(["pdf"]);
  });
  it("leaves ordinary questions alone", () => {
    for (const q of ["লজিক গেট কী?", "২৫% ছাড়ে দাম কত?", "What is photosynthesis?", "উত্তর মেরু কোথায়?", "hi"]) expect(deskHints(q)).toEqual([]);
  });
  it("a long text can become a quiz or be checked", () => {
    expect(deskHints("শব্দ ".repeat(80))).toEqual(["quiz", "writing"]);
  });
});

describe("tool addresses", () => {
  it("opens the five tools beside Disha, and nothing else", () => {
    expect(deskOf("/bn/study/quiz-maker?run=1")).toEqual({ tool: "quiz", search: "run=1" });
    expect(deskOf("/study/planner")).toEqual({ tool: "planner", search: "" });
    expect(deskOf("/en/study/pdf/#x")).toEqual({ tool: "pdf", search: "" });
    for (const p of ["/bn/study", "/bn/study/tutor", "/bn/exams/practice", "/bn/login?next=%2Fbn%2Fstudy%2Fpdf"]) expect(deskOf(p)).toBeNull();
  });
});
