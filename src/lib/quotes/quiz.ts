/*
 * "Whose words?": the quote is shown, four names below it, one of them right. Only quotes whose source was
 * checked are asked, so nobody learns a wrong name. No points, no AI; the questions are made in the browser
 * from a pool that is the same for everyone.
 */
export const QUIZ_SIZE = 10;
export const QUIZ_CHOICES = 4;

export type PoolQuote = { id: string; no: number; text: string; author: string; authorSlug: string | null; source: string | null; categorySlug: string | null; locale: string };
export type QuizQuestion = { quote: PoolQuote; choices: string[] };

export function shuffled<T>(list: T[], random: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const letters = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}]+/gu, " ").trim();

/** Quotes that don't give the answer away by naming their author. */
export const askable = (q: PoolQuote) => !letters(q.author).split(" ").some((w) => w.length > 3 && letters(q.text).includes(w));

/** Up to ten questions, one author asked at most twice; none while fewer than four authors can be named. */
export function makeQuiz(pool: PoolQuote[], random: () => number = Math.random): QuizQuestion[] {
  const usable = pool.filter(askable);
  const names = [...new Set(usable.map((q) => q.author))];
  if (names.length < QUIZ_CHOICES) return [];
  const asked = new Map<string, number>();
  const out: QuizQuestion[] = [];
  for (const quote of shuffled(usable, random)) {
    if (out.length === QUIZ_SIZE) break;
    const n = asked.get(quote.author) ?? 0;
    if (n > 1) continue;
    asked.set(quote.author, n + 1);
    // People quoted in the same language make the harder, fairer wrong answers.
    const near = [...new Set(usable.filter((q) => q.locale === quote.locale).map((q) => q.author))];
    const others = shuffled(near.filter((a) => a !== quote.author), random);
    const rest = shuffled(names.filter((a) => a !== quote.author && !near.includes(a)), random);
    out.push({ quote, choices: shuffled([quote.author, ...[...others, ...rest].slice(0, QUIZ_CHOICES - 1)], random) });
  }
  return out;
}
