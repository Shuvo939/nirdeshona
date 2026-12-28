/* Passing bar for a model on the written samples (pure, for the browser too). */

export type EvalRow = { id: string; ms: number; problem: string | null; said: string };
export const PASS = { rate: 0.95, ms: 6000 };
export function verdictOf(rows: EvalRow[]) {
  const ms = rows.map((r) => r.ms).sort((x, y) => x - y);
  const p90 = ms[Math.max(0, Math.ceil(ms.length * 0.9) - 1)] ?? 0;
  const rate = rows.length ? rows.filter((r) => !r.problem).length / rows.length : 0;
  return { rate, p90, pass: rate >= PASS.rate && p90 <= PASS.ms };
}
