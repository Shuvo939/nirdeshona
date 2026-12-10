import { describe, expect, it } from "vitest";

import { ageBetween, nextBirthday, parseYmd, withinLimit } from "./age";
import { groupAmount, parseAmount, takaInWords, toBanglaDigits, wordsBn, wordsEn } from "./amount-words";
import { fromBangla, toBangla } from "./bangla-date";
import { convertLand, roundLand } from "./land";

describe("amount in words", () => {
  it("Bangla words with lakh and crore", () => {
    expect(wordsBn(0)).toBe("শূন্য");
    expect(wordsBn(99)).toBe("নিরানব্বই");
    expect(wordsBn(105)).toBe("একশত পাঁচ");
    expect(wordsBn(125000)).toBe("এক লক্ষ পঁচিশ হাজার");
    expect(wordsBn(10000000)).toBe("এক কোটি");
    expect(wordsBn(25_50_75_321)).toBe("পঁচিশ কোটি পঞ্চাশ লক্ষ পঁচাত্তর হাজার তিনশত একুশ");
  });
  it("English, Indian and international", () => {
    expect(wordsEn(125000)).toBe("one lakh twenty-five thousand");
    expect(wordsEn(125000, "international")).toBe("one hundred twenty-five thousand");
    expect(wordsEn(1_000_000, "international")).toBe("one million");
    expect(wordsEn(21)).toBe("twenty-one");
  });
  it("taka with paisa for cheques", () => {
    expect(takaInWords(1250.5, "bn")).toBe("এক হাজার দুইশত পঞ্চাশ টাকা পঞ্চাশ পয়সা মাত্র");
    expect(takaInWords(125000, "en")).toBe("Taka One Lakh Twenty-Five Thousand Only");
    expect(takaInWords(10.05, "en")).toBe("Taka Ten And Five Paisa Only");
  });
  it("parses and groups amounts", () => {
    expect(parseAmount("১,২৫,০০০")).toBe(125000);
    expect(parseAmount("৳ 1,250.50")).toBe(1250.5);
    expect(parseAmount("abc")).toBeNull();
    expect(groupAmount(1250000, "en")).toBe("12,50,000");
    expect(groupAmount(1250000, "en", "international")).toBe("1,250,000");
    expect(groupAmount(1250000.5, "bn")).toBe("১২,৫০,০০০.৫০");
    expect(toBanglaDigits(2026)).toBe("২০২৬");
  });
});

describe("Bangla calendar (2019 revision)", () => {
  it("fixed national days", () => {
    expect(toBangla(2026, 3, 14)).toMatchObject({ year: 1433, month: 0, day: 1 });
    expect(toBangla(2025, 11, 16)).toMatchObject({ year: 1432, month: 8, day: 1 });
    expect(toBangla(2026, 1, 21)).toMatchObject({ year: 1432, month: 10, day: 8 });
    expect(toBangla(2024, 1, 21)).toMatchObject({ month: 10, day: 8 });
    expect(toBangla(2026, 2, 26)).toMatchObject({ month: 11, day: 12 });
    expect(toBangla(2024, 2, 26)).toMatchObject({ month: 11, day: 12 });
    expect(toBangla(2026, 3, 13)).toMatchObject({ year: 1432, month: 11, day: 30 });
  });
  it("round-trips every day of a leap cycle", () => {
    for (let t = Date.UTC(2023, 0, 1); t < Date.UTC(2027, 0, 1); t += 86_400_000) {
      const g = new Date(t);
      const b = toBangla(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate());
      expect(fromBangla(b.year, b.month, b.day)).toEqual({ year: g.getUTCFullYear(), month: g.getUTCMonth(), day: g.getUTCDate() });
    }
  });
});

describe("age", () => {
  it("years, months and days", () => {
    expect(ageBetween(parseYmd("2000-01-15")!, parseYmd("2026-12-10")!)).toMatchObject({ years: 26, months: 10, days: 25 });
    expect(ageBetween(parseYmd("2000-03-31")!, parseYmd("2000-05-01")!)).toMatchObject({ years: 0, months: 1, days: 1 });
    expect(ageBetween(parseYmd("2026-12-11")!, parseYmd("2026-12-10")!)).toBeNull();
    expect(parseYmd("2026-02-30")).toBeNull();
  });
  it("next birthday and age limits", () => {
    expect(nextBirthday(parseYmd("2000-12-20")!, parseYmd("2026-12-10")!)).toMatchObject({ inDays: 10, turning: 26 });
    expect(nextBirthday(parseYmd("2004-02-29")!, parseYmd("2026-01-01")!).date).toEqual({ y: 2026, m: 1, d: 28 });
    expect(withinLimit({ years: 30, months: 0, days: 0 }, 18, 30)).toBe(true);
    expect(withinLimit({ years: 30, months: 0, days: 1 }, 18, 30)).toBe(false);
    expect(withinLimit({ years: 17, months: 11, days: 0 }, 18, 30)).toBe(false);
  });
});

describe("land", () => {
  it("standard Bangladesh units", () => {
    const r = Object.fromEntries(convertLand(1, "acre").map((x) => [x.id, roundLand(x.value)]));
    expect(r.decimal).toBe(100);
    expect(r.sqft).toBe(43560);
    expect(roundLand(convertLand(1, "bigha").find((x) => x.id === "katha")!.value)).toBe(20);
    expect(roundLand(convertLand(1, "katha").find((x) => x.id === "chhatak")!.value)).toBe(16);
  });
});
