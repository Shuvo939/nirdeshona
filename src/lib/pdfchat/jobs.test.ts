import { describe, expect, it } from "vitest";

import { holed, linesBehind, linesWith, pageReadable, searchPages } from "./find";
import { ITEMS_MAX, jobMarkdown, pageRanges, parseJob, spread } from "./jobs";
import { chunkPages } from "./rules";

describe("text for a page job", () => {
  const chunks = Array.from({ length: 40 }, (_, i) => ({ page: i + 1, text: "ক".repeat(1000) }));
  it("takes everything when it fits, only from the chosen pages", () => {
    expect(spread(chunks, 3, 5)).toMatchObject({ share: 1, chunks: [{ page: 3 }, { page: 4 }, { page: 5 }] });
  });
  it("takes pieces from start to end when it doesn't, and says how much", () => {
    const r = spread(chunks, 1, 40, 10_000);
    expect(r.chunks).toHaveLength(10);
    expect(r.chunks[0].page).toBe(1);
    expect(r.chunks.at(-1)!.page).toBeGreaterThan(35);
    expect(r.share).toBeCloseTo(0.25);
  });
  it("leaves text read from a picture as it is (only a PDF's own text needs its signs put right)", () => {
    expect(chunkPages([{ page: 1, text: "কিতাব পড়ি", read: true }])[0].text).toBe("কিতাব পড়ি");
  });
});

describe("the reply of a page job", () => {
  it("keeps usable items, and only pages that were sent", () => {
    const r = parseJob(JSON.stringify({ answer: "কোষ নিয়ে", items: [{ front: "কোষ", back: "জীবনের একক", page: 2 }, { front: "কোষ", back: "আবার", page: 2 }, { front: "টিস্যু", back: "", page: 2 }, { front: "অঙ্গ", back: "টিস্যু দিয়ে গড়া", page: 9 }], pages: [2, 9] }), "terms", [1, 2]);
    expect(r).toEqual({ answer: "কোষ নিয়ে", items: [{ front: "কোষ", back: "জীবনের একক", page: 2 }, { front: "অঙ্গ", back: "টিস্যু দিয়ে গড়া", page: null }], pages: [2] });
  });
  it("needs questions for questions and an answer for the rest", () => {
    expect(parseJob('{"answer":"x y","items":[],"pages":[]}', "questions", [1])).toBeNull();
    expect(parseJob('{"answer":"","items":[],"pages":[]}', "summary", [1])).toBeNull();
    expect(parseJob("sorry", "summary", [1])).toBeNull();
    expect(parseJob(JSON.stringify({ answer: "", items: Array.from({ length: 30 }, (_, i) => ({ front: `q${i}`, back: "a", page: 1 })), pages: [] }), "questions", [1])!.items).toHaveLength(ITEMS_MAX);
  });
  it("writes page numbers and results in short", () => {
    expect(pageRanges([3, 5, 6, 7, 9])).toBe("3, 5–7, 9");
    expect(jobMarkdown({ answer: "a", items: [{ front: "f", back: "b", page: null }] })).toBe("a\n\n**f**\n\nb");
  });
});

describe("finding words on a page", () => {
  // As PDFs give them: a sign before its letter, a conjunct with no letter at all.
  const lines = ["আ\0লাক পযায় ঘেট থাইলাকেয়েড", "পািন \0ভেঙ অি\0েজন \0বর হয়", "কাব\0ন ডাই-অ\0াইড \0থেক শকরা"];
  it("finds a word whose conjunct is lost, on its page and line", () => {
    expect(searchPages(["কিছু নেই", lines.join("\n")], "অক্সিজেন")).toEqual([{ page: 2, n: 1 }]);
    expect(linesWith(lines, "অক্সাইড")).toEqual([2]);
    expect(linesWith(lines, "থাইলাকয়েড")).toEqual([0]);
    expect(linesWith(lines, "মাইটোকন্ড্রিয়া")).toEqual([]);
    expect(searchPages(lines, "প")).toEqual([]);
  });
  it("finds English whatever its case, also across two lines", () => {
    expect(linesWith(["This is called", "photosynthesis."], "Called Photosynthesis")).toEqual([0, 1]);
  });
  it("picks the lines an answer rests on", () => {
    const page = ["Where it happens", "Photosynthesis happens in the chloroplasts of a leaf.", "Young stems do a little too.", "Water comes up from the roots."];
    expect(linesBehind(page, "Where does photosynthesis happen?", "It happens in the chloroplasts of the leaf.")).toEqual([1]);
  });
  it("knows a page with no real text", () => {
    expect(pageReadable("  12 \n ")).toBe(false);
    expect(pageReadable("সালোকসংশ্লেষণ কাকে বলে তা লিখুন")).toBe(true);
  });
});

describe("a PDF whose Bangla lost its conjuncts", () => {
  it("is told from a whole one, and English is never one", () => {
    expect(holed("সবুজ উ\u0000দ সূর্যের আলো দিয়ে খাদ্য তৈরি করে, এই \u0000\u0000য়াকে সালোকসং\u0000ষণ বলে")).toBe(true);
    expect(holed("সবুজ উদ্ভিদ সূর্যের আলো দিয়ে খাদ্য তৈরি করে, এই প্রক্রিয়াকে সালোকসংশ্লেষণ বলে। ক্ষুদ্র, যুক্তাক্ষর, দুঃখ, বাঁশি, ড়, ঢ়, য়")).toBe(false);
    expect(holed("Photosynthesis is how green plants make their food from light")).toBe(false);
  });
});
