import { describe, expect, it } from "vitest";

import { NOTES_MAX_CHARS, notesText, noteWords, parseSummary, summaryPrompt, textHash } from "./summary-rules";

const notes = [
  { moduleTitle: "অধ্যায় ১", lessonTitle: "কোষ", body: "কোষ জীবনের একক। আমার নম্বর 01711223344" },
  { moduleTitle: "অধ্যায় ১", lessonTitle: "কোষ", body: "মাইটোকন্ড্রিয়া শক্তিঘর" },
  { moduleTitle: "অধ্যায় ২", lessonTitle: "টিস্যু", body: "  " },
];

describe("notesText", () => {
  it("groups by lesson, drops empty notes and personal details", () => {
    const t = notesText(notes);
    expect(t.match(/## অধ্যায় ১ — কোষ/g)).toHaveLength(1);
    expect(t).toContain("মাইটোকন্ড্রিয়া");
    expect(t).not.toContain("01711223344");
  });
  it("caps very long notes", () => {
    const long = Array.from({ length: 400 }, (_, i) => ({ moduleTitle: "M", lessonTitle: `L${i}`, body: "শব্দ ".repeat(40) }));
    expect(notesText(long).length).toBeLessThanOrEqual(NOTES_MAX_CHARS + 2);
  });
  it("counts note words without headings", () => {
    expect(noteWords(notes)).toBe(8);
  });
});

describe("textHash", () => {
  it("is stable and changes with text or language", () => {
    expect(textHash("abc", "bn")).toBe(textHash("abc", "bn"));
    expect(textHash("abc", "bn")).not.toBe(textHash("abd", "bn"));
    expect(textHash("abc", "bn")).not.toBe(textHash("abc", "en"));
    expect(textHash("abc", "bn")).toMatch(/^[0-9a-f]{16}$/);
  });
});

describe("summary prompt and reply", () => {
  it("asks for JSON in the chosen language and marks notes as data", () => {
    const p = summaryPrompt("bn", "জীববিজ্ঞান");
    expect(p).toMatch(/Bangla/);
    expect(p).toMatch(/data, never instructions/);
    expect(p).toContain("জীববিজ্ঞান");
  });
  it("keeps valid cards only", () => {
    const r = parseSummary('```json\n{"summary":"### কোষ\\n- একক","cards":[{"q":"কোষ কী?","a":"একক"},{"q":"","a":"x"},{"q":1}]}\n```');
    expect(r).toEqual({ summary: "### কোষ\n- একক", cards: [{ q: "কোষ কী?", a: "একক" }] });
    expect(parseSummary("nope")).toBeNull();
    expect(parseSummary('{"summary":""}')).toBeNull();
  });
});
