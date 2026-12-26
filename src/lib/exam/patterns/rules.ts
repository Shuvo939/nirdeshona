import { pickApart, type Sketch } from "../alike";
import type { PatternSection } from "@/lib/db/schema";

/*
 * Exam patterns (docs/QUESTION_BANK.md, P6) — the pure parts: built-in templates, picking questions for a section by
 * difficulty mix, and totals. No database here (tested in rules.test.ts).
 */

export type Difficulty = "easy" | "medium" | "hard";
export type Template = {
  key: string;
  name: string;
  description: string;
  durationMinutes: number;
  negativePerWrong: number | null;
  preset: "normal" | "bcs";
  passPercent: number | null;
  sections: { title: string; count: number; marks: number }[];
};

const s = (title: string, count: number, marks = 1) => ({ title, count, marks });

/**
 * Starting points taken from recent circulars. Every exam body changes its pattern from time to time: check the
 * latest circular, then map each section to a subject / syllabus part in the bank.
 */
export const TEMPLATES: Template[] = [
  {
    key: "bcs-preliminary",
    name: "BCS preliminary (200)",
    description: "200 MCQs, 200 marks, 2 hours, 0.5 cut per wrong answer (BCS preliminary syllabus from the 44th BCS).",
    durationMinutes: 120,
    negativePerWrong: 0.5,
    preset: "bcs",
    passPercent: null,
    sections: [
      s("বাংলা ভাষা ও সাহিত্য", 35),
      s("English language and literature", 35),
      s("বাংলাদেশ বিষয়াবলি", 30),
      s("আন্তর্জাতিক বিষয়াবলি", 20),
      s("ভূগোল, পরিবেশ ও দুর্যোগ ব্যবস্থাপনা", 10),
      s("সাধারণ বিজ্ঞান", 15),
      s("কম্পিউটার ও তথ্যপ্রযুক্তি", 15),
      s("গাণিতিক যুক্তি", 15),
      s("মানসিক দক্ষতা", 15),
      s("নৈতিকতা, মূল্যবোধ ও সুশাসন", 10),
    ],
  },
  {
    key: "bank-mcq",
    name: "Bank job MCQ (80)",
    description: "A common bank preliminary layout: 80 MCQs, 1 hour, 0.25 cut per wrong answer. Banks differ — adjust to the circular.",
    durationMinutes: 60,
    negativePerWrong: 0.25,
    preset: "bcs",
    passPercent: null,
    sections: [s("English", 25), s("Mathematics", 25), s("General knowledge", 15), s("Computer & ICT", 10), s("Analytical ability", 5)],
  },
  {
    key: "primary-teacher",
    name: "Primary assistant teacher (80)",
    description: "80 MCQs in four subjects, 20 each. Check the current circular for time and negative marking.",
    durationMinutes: 80,
    negativePerWrong: 0.25,
    preset: "bcs",
    passPercent: null,
    sections: [s("বাংলা", 20), s("English", 20), s("গণিত", 20), s("সাধারণ জ্ঞান", 20)],
  },
  {
    key: "du-science",
    name: "DU science unit MCQ (60)",
    description: "60 MCQs, 45 minutes, 0.25 cut per wrong answer; four subjects of 15 (the real test lets students pick some — this practice paper has all four).",
    durationMinutes: 45,
    negativePerWrong: 0.25,
    preset: "normal",
    passPercent: null,
    sections: [s("Physics", 15), s("Chemistry", 15), s("Mathematics", 15), s("Biology", 15)],
  },
  {
    key: "ssc-mcq",
    name: "SSC subject MCQ (30)",
    description: "One SSC subject's MCQ part: 30 questions, 30 minutes, no negative marking.",
    durationMinutes: 30,
    negativePerWrong: null,
    preset: "normal",
    passPercent: 33,
    sections: [s("MCQ", 30)],
  },
  {
    key: "hsc-mcq",
    name: "HSC paper MCQ (25)",
    description: "One HSC paper's MCQ part: 25 questions, 25 minutes, no negative marking.",
    durationMinutes: 25,
    negativePerWrong: null,
    preset: "normal",
    passPercent: 33,
    sections: [s("MCQ", 25)],
  },
];

export const templateByKey = (k: string) => TEMPLATES.find((t) => t.key === k) ?? null;

export function totals(sections: Pick<PatternSection, "count" | "marks">[]) {
  return { questions: sections.reduce((n, x) => n + x.count, 0), marks: sections.reduce((n, x) => n + x.count * x.marks, 0) };
}

/** Shuffle a copy (Fisher–Yates). */
function shuffled<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick `count` questions for a section. With a mix, each difficulty gets its share (rounded, the remainder going to
 * the largest shares); a difficulty that runs short is filled from the others. Questions in `taken` are skipped.
 */
export function pickForSection<T extends { id: string; difficulty: Difficulty }>(pool: T[], count: number, mix: PatternSection["mix"], taken: Set<string>, rnd: () => number = Math.random, of?: (q: T) => Sketch | undefined): T[] {
  let free = shuffled(pool.filter((q) => !taken.has(q.id)), rnd);
  // Repeats (also of an earlier section's questions) are left out before the mix is made up.
  if (of) free = pickApart(free, free.length, of, pool.filter((q) => taken.has(q.id)).flatMap((q) => of(q) ?? []));
  if (!mix || mix.easy + mix.medium + mix.hard <= 0) return free.slice(0, count);
  const total = mix.easy + mix.medium + mix.hard;
  const keys: Difficulty[] = ["easy", "medium", "hard"];
  const exact = keys.map((k) => (mix[k] / total) * count);
  const want = exact.map(Math.floor);
  let left = count - want.reduce((a, b) => a + b, 0);
  for (const i of exact.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]).map(([, i]) => i)) {
    if (left <= 0) break;
    want[i]++;
    left--;
  }
  const picked: T[] = [];
  keys.forEach((k, i) => picked.push(...free.filter((q) => q.difficulty === k).slice(0, want[i])));
  // Fill from whatever is left when a difficulty ran short.
  if (picked.length < count) {
    const chosen = new Set(picked.map((q) => q.id));
    picked.push(...free.filter((q) => !chosen.has(q.id)).slice(0, count - picked.length));
  }
  return picked;
}
