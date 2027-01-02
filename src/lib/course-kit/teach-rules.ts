/*
 * What the teacher's page makes of the learners' results (./teach.ts): where many stop, which questions most get wrong.
 * Counts only, never a name; a wrong answer is shown only when at least two learners gave it. Pure.
 */
export type KeyStats = { key: string; /** Learners with a row: opened or answered it. */ readers: number; done: number; /** Opened more than a week ago and not finished. */ left: number; /** Mean of the latest results in percent; null = nobody answered. */ accuracy: number | null; tried: number };

/** With fewer learners than this nothing can be said about a lesson or question. */
export const ENOUGH = 5;

export type Trouble = KeyStats & { why: ("stop" | "wrong")[]; weight: number };
/** The places where learners get stuck, the worst first: half or more leave it unfinished, or under 60% right. */
export function troubles(rows: KeyStats[]): Trouble[] {
  return rows
    .flatMap((r) => {
      const stop = r.readers >= ENOUGH && r.left / r.readers >= 0.5;
      const wrong = r.tried >= ENOUGH && r.accuracy !== null && r.accuracy < 60;
      if (!stop && !wrong) return [];
      // How many people it concerns counts as much as how bad it is.
      const weight = Math.max(stop ? r.left : 0, wrong ? r.tried * (1 - r.accuracy! / 100) : 0);
      return [{ ...r, why: [...(stop ? (["stop"] as const) : []), ...(wrong ? (["wrong"] as const) : [])], weight }];
    })
    .sort((a, b) => b.weight - a.weight || a.key.localeCompare(b.key));
}

export type Tried = { /** What they gave, as text; null = left empty. */ said: string | null; right: boolean };
export type Hard = { at: number; asked: number; wrong: number; empty: number; /** Percent of those asked. */ rate: number; /** The wrong answers of two or more, the commonest first. */ common: { said: string; n: number }[] };
/** One learner's answers after another → each question: how many got it wrong and with what. In the paper's own order. */
export function hardest(learners: Tried[][]): Hard[] {
  const size = Math.max(0, ...learners.map((l) => l.length));
  return Array.from({ length: size }, (_, at) => {
    const got = learners.flatMap((l) => l[at] ?? []);
    const wrong = got.filter((x) => !x.right);
    const said = new Map<string, { said: string; n: number }>();
    for (const w of wrong) {
      if (w.said === null) continue;
      const key = w.said.toLowerCase().replace(/\s+/g, " ").trim();
      const had = said.get(key);
      if (had) had.n++;
      else said.set(key, { said: w.said.trim(), n: 1 });
    }
    return {
      at, asked: got.length, wrong: wrong.length, empty: wrong.filter((w) => w.said === null).length, rate: got.length ? Math.round((wrong.length / got.length) * 100) : 0,
      common: [...said.values()].filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 3),
    };
  });
}
