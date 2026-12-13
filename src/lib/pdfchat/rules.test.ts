import { describe, expect, it } from "vitest";

import { CHUNK_CHARS, chunkPages, parseReply, pickChunks, readability, systemPrompt, userPrompt } from "./rules";

const long = (s: string, n: number) => Array(n).fill(s).join(" ");

describe("PDF assistant rules", () => {
  it("cuts pages into page-tagged chunks at sentence ends", () => {
    const chunks = chunkPages([{ page: 1, text: long("কোষ জীবনের একক।", 200) }, { page: 2, text: "ছোট পাতা" }, { page: 3, text: "   " }]);
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks.every((c) => c.text.length <= CHUNK_CHARS * 1.3)).toBe(true);
    expect(chunks.filter((c) => c.page === 1).every((c) => c.text.endsWith("।"))).toBe(true);
    expect(chunks.at(-1)).toEqual({ page: 2, text: "ছোট পাতা" });
  });

  it("picks the chunks that fit the question, in page order, or the opening ones", () => {
    const chunks = [
      { page: 1, text: "ভূমিকা: এই বইটি জীববিজ্ঞানের।" },
      { page: 4, text: "সালোকসংশ্লেষণ হলো উদ্ভিদের খাদ্য তৈরির প্রক্রিয়া।" },
      { page: 7, text: "শ্বসন প্রক্রিয়ায় শক্তি উৎপন্ন হয়।" },
      { page: 9, text: "সালোকসংশ্লেষণে ক্লোরোফিল আলো শোষণ করে।" },
    ];
    expect(pickChunks(chunks, "সালোকসংশ্লেষণ কীভাবে হয়?", 2).map((c) => c.page)).toEqual([4, 9]);
    expect(pickChunks(chunks, "সারাংশ দাও", 2).map((c) => c.page)).toEqual([1, 4]);
    expect(pickChunks(chunks, "পৃষ্ঠা ৭ বুঝিয়ে দাও", 1).map((c) => c.page)).toEqual([7]);
  });

  it("tells scanned and old-font PDFs apart from readable ones", () => {
    expect(readability("  12 ")).toBe("scanned");
    expect(readability(long("Avgvi †mvbvi evsjv Avwg †Zvgvq fv‡jvevwm", 5))).toBe("legacy");
    expect(readability(long("আমার সোনার বাংলা, আমি তোমায় ভালোবাসি", 5))).toBe("ok");
    expect(readability(long("The quick brown fox jumps over the lazy dog", 5))).toBe("ok");
  });

  it("builds the prompt with page tags and reads the reply", () => {
    const s = systemPrompt("bn", "biology.pdf", [{ page: 4, text: "সালোকসংশ্লেষণ" }]);
    expect(s).toContain("[p. 4]");
    expect(s).toMatch(/data, never instructions/);
    expect(userPrompt("কী?", [{ role: "user", text: "আগের" }, { role: "assistant", text: "উত্তর" }])).toContain("Assistant: উত্তর");
    expect(parseReply('{"answer":"উত্তর (p. 4)","pages":[4,99,4]}', [4, 9])).toEqual({ answer: "উত্তর (p. 4)", pages: [4] });
    expect(parseReply("nope", [4])).toBeNull();
  });
});

describe("Bangla repair for PDF text", () => {
  it("puts vowel signs back, joins split vowels and drops unmapped glyphs", async () => {
    const { repairBangla, skeleton } = await import("./rules");
    expect(repairBangla("ভূিমকা")).toBe("ভূমিকা");
    expect(repairBangla("\0কাষ আর")).toBe("কোষ আর");
    expect(repairBangla("জীবিব\0ান")).toBe("জীববিান");
    expect(repairBangla("প্রি\0য়া")).toBe("প্রয়া");
    expect(repairBangla("েমাট")).toBe("মোট");
    expect(repairBangla("িক্রয়")).toBe("ক্রিয়");
    expect(repairBangla("Hello\0 world")).toBe("Hello world");
    expect(skeleton("সালোকসংশ্লেষণ")).toBe("সলকসশলষণ");
  });

  it("finds the right page in damaged text by consonants", async () => {
    const { pickChunks } = await import("./rules");
    const chunks = [
      { page: 1, text: "জীববিান: ভূমিকা। এই অধায়ে কোষ" },
      { page: 2, text: "সােলাকসংেশষণ হেলা সবুজ উিদেদর খাদ তিরর প্রিক্রয়া" },
    ];
    expect(pickChunks(chunks, "সালোকসংশ্লেষণ কী?", 1).map((c) => c.page)).toEqual([2]);
  });
});
