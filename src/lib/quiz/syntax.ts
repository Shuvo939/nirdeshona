/*
 * Embeddable quizzes (Step 14). A line `::quiz[exam-slug]` in an article or lesson shows a short
 * quiz from a practice exam; other sites use the iframe at /<lang>/embed/quiz/<slug>.
 * Client-safe: no server imports.
 */
import { keepTogether } from "@/lib/exam/alike";

/** Exam slugs are slugify() output: letters (Bangla too), digits and hyphens. */
export const QUIZ_LINE = /^::quiz\[([\p{L}\p{M}\p{N}-]{1,80})\]$/u;

/** Question types an embedded quiz can show and grade by rules alone. */
export const QUIZ_TYPES = ["mcq_single", "mcq_multi", "true_false"] as const;
export type QuizType = (typeof QUIZ_TYPES)[number];

export function quizRefs(markdown: string): string[] {
  const refs = new Set<string>();
  for (const line of markdown.split("\n")) {
    const m = line.trim().match(QUIZ_LINE);
    if (m) refs.add(m[1]);
  }
  return [...refs].slice(0, 10);
}

export const quizEmbedLine = (slug: string) => `::quiz[${slug}]`;

export function quizIframe(origin: string, lang: string, slug: string, title: string) {
  const safeTitle = title.replace(/[<>"&]/g, "");
  return `<iframe src="${origin}/${lang}/embed/quiz/${encodeURIComponent(slug)}" title="${safeTitle}" width="100%" height="560" style="border:0;border-radius:16px;max-width:720px" loading="lazy"></iframe>`;
}

/** Pick `n` of the questions at random (Fisher–Yates on a copy); all of them when n is empty. */
export function drawSome<T>(items: T[], n: number | null, rand = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return n && n < a.length ? a.slice(0, n) : a;
}

export type QuizOption = { id: string; text: string };
export type QuizQuestion = {
  id: string;
  type: QuizType;
  marks: number;
  options: QuizOption[];
  /** Questions asking the same thing share a number: a drawn round takes one of them. */
  same?: number;
  /** Questions on one passage share a number: they are asked one after another. */
  group?: number;
};

/** One round of a quiz: a random set without repeats, a passage's questions side by side. */
export function drawRound(items: QuizQuestion[], n: number | null, rand = Math.random): QuizQuestion[] {
  const drawn = !!n && n < items.length;
  const said = new Set<number>();
  const list = drawSome(items, null, rand).filter((q) => {
    if (!drawn || q.same === undefined) return true;
    if (said.has(q.same)) return false;
    said.add(q.same);
    return true;
  });
  return keepTogether(drawn ? list.slice(0, n) : list, (q) => (q.group === undefined ? null : String(q.group)));
}
export type QuizPayload = {
  examId: string;
  slug: string;
  title: string;
  locale: string;
  /** Questions per round (the exam's Random-mode count), or null for all. */
  drawCount: number | null;
  shuffleOptions: boolean;
  questions: QuizQuestion[];
};

export type QuizResult = {
  score: number;
  max: number;
  items: { id: string; correct: boolean; answered: boolean; score: number; correctIds: string[]; explanation: string | null }[];
};
