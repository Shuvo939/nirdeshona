import { UGC_BANDS, type Band } from "../grades";

/*
 * Grade rules of universities (pure). A rule stands here only when the university's own page was read, with the
 * day it was read; the others use "own", which starts as the UGC's and can be changed line by line.
 */
export type ScaleId = "ugc" | "nsu" | "aiub" | "aiub-old" | "uiu" | "own";
export type Scale = { id: ScaleId; bn: string; en: string; bands: Band[]; source?: { name: string; url: string; on: string } };

const ON = "2026-12-30";
const b = (rows: [min: number, letter: string, point: number][]): Band[] => rows.map(([min, letter, point]) => ({ min, letter, point }));

export const SCALES: Scale[] = [
  { id: "ugc", bn: "ইউজিসির অভিন্ন নিয়ম (বেশির ভাগ বিশ্ববিদ্যালয়)", en: "UGC uniform rule (most universities)", bands: UGC_BANDS, source: { name: "ru.ac.bd", url: "https://www.ru.ac.bd/oia/?p=917", on: ON } },
  {
    id: "nsu", bn: "নর্থ সাউথ (NSU)", en: "North South (NSU)", source: { name: "northsouth.edu", url: "http://www.northsouth.edu/academic/grading-policy.html", on: ON },
    bands: b([[93, "A", 4], [90, "A-", 3.7], [87, "B+", 3.3], [83, "B", 3], [80, "B-", 2.7], [77, "C+", 2.3], [73, "C", 2], [70, "C-", 1.7], [67, "D+", 1.3], [60, "D", 1], [0, "F", 0]]),
  },
  {
    id: "aiub", bn: "এআইইউবি (AIUB), স্প্রিং ২০১৬-১৭ থেকে", en: "AIUB, from Spring 2016-17", source: { name: "aiub.edu", url: "https://www.aiub.edu/academic-regulations/grading-system", on: ON },
    bands: b([[90, "A+", 4], [85, "A", 3.75], [80, "B+", 3.5], [75, "B", 3.25], [70, "C+", 3], [65, "C", 2.75], [60, "D+", 2.5], [50, "D", 2.25], [0, "F", 0]]),
  },
  {
    id: "aiub-old", bn: "এআইইউবি (AIUB), তার আগের", en: "AIUB, before that", source: { name: "aiub.edu", url: "https://www.aiub.edu/academic-regulations/grading-system", on: ON },
    bands: b([[94, "A+", 4], [90, "A", 3.75], [86, "A-", 3.5], [82, "B+", 3.25], [78, "B", 3], [74, "B-", 2.75], [70, "C+", 2.5], [66, "C", 2.25], [62, "C-", 2], [58, "D+", 1.75], [54, "D", 1.5], [50, "D-", 1], [0, "F", 0]]),
  },
  {
    id: "uiu", bn: "ইউনাইটেড ইন্টারন্যাশনাল (UIU)", en: "United International (UIU)", source: { name: "uiu.ac.bd", url: "https://www.uiu.ac.bd/?p=104", on: ON },
    bands: b([[90, "A", 4], [86, "A-", 3.67], [82, "B+", 3.33], [78, "B", 3], [74, "B-", 2.67], [70, "C+", 2.33], [66, "C", 2], [62, "C-", 1.67], [58, "D+", 1.33], [55, "D", 1], [0, "F", 0]]),
  },
  { id: "own", bn: "নিজের নিয়ম বসাই", en: "Set my own rule", bands: UGC_BANDS },
];
export const scaleOf = (id: string) => SCALES.find((s) => s.id === id) ?? SCALES[0];

/** A rule someone typed, put in order; the last line always starts at 0. Null when it can't be used. */
export function cleanBands(raw: unknown): Band[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const rows = raw.slice(0, 20).flatMap((r): Band[] => {
    const letter = typeof r?.letter === "string" ? r.letter.trim().slice(0, 4) : "";
    const [min, point] = [Number(r?.min), Number(r?.point)];
    if (!letter || seen.has(letter) || !(min >= 0 && min <= 100) || !(point >= 0 && point <= 10)) return [];
    seen.add(letter);
    return [{ letter, min, point }];
  }).sort((a, b) => b.min - a.min);
  if (rows.length < 2) return null;
  rows[rows.length - 1] = { ...rows[rows.length - 1], min: 0 };
  return rows;
}
export const topPoint = (bands: Band[]) => Math.max(...bands.map((x) => x.point));
