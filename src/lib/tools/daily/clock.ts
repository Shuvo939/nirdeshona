/*
 * The clocks (pure). Everything goes by the wall clock, so a hidden tab, a locked phone or a reload loses
 * nothing: a run knows when it began and how long it stood still.
 */
export type Phase = "study" | "short" | "long";
export type Run = { from: number; /** Since when it stands still. */ held: number | null; /** Milliseconds it stood still before. */ still: number };
export const spent = (r: Run, now: number) => Math.max(0, (r.held ?? now) - r.from - r.still);
export const hold = (r: Run, now: number): Run => (r.held === null ? { ...r, held: now } : r);
export const goOn = (r: Run, now: number): Run => (r.held === null ? r : { ...r, held: null, still: r.still + (now - r.held) });

export type Plan = { study: number; short: number; long: number; /** Rounds before the long break. */ rounds: number };
export const PLANS = { classic: { study: 25, short: 5, long: 15, rounds: 4 }, deep: { study: 50, short: 10, long: 20, rounds: 3 }, small: { study: 15, short: 3, long: 10, rounds: 4 } } as const satisfies Record<string, Plan>;
export type PlanKey = keyof typeof PLANS;
export const LIMITS = { study: [5, 120], short: [1, 30], long: [5, 60], rounds: [1, 8] } as const;
export const planOf = (p: Plan): PlanKey | null => (Object.keys(PLANS) as PlanKey[]).find((k) => (["study", "short", "long", "rounds"] as const).every((f) => PLANS[k][f] === p[f])) ?? null;
export const minutesOf = (p: Plan, phase: Phase) => p[phase];

export type Focus = Run & { phase: Phase; /** Milliseconds this stretch is meant to last. */ ms: number; /** Rounds finished in this set. */ round: number; label: string };
export const begin = (p: Plan, phase: Phase, round: number, label: string, now: number): Focus => ({ from: now, held: null, still: 0, phase, ms: minutesOf(p, phase) * 60_000, round, label });
/** What comes after a stretch: a break after study, study after a break; a new set after the long one. */
export function after(f: Pick<Focus, "phase" | "round">, p: Plan): { phase: Phase; round: number } {
  if (f.phase === "study") return f.round + 1 >= p.rounds ? { phase: "long", round: p.rounds } : { phase: "short", round: f.round + 1 };
  return { phase: "study", round: f.phase === "long" ? 0 : f.round };
}

/** One finished stretch of study. `sent`: it is in the study plan. */
export type Done = { at: number; day: string; seconds: number; label: string; whole: boolean; sent?: boolean };
/** Seconds of study on each of the last days, the oldest first. */
export function perDay(log: Done[], days: string[]): number[] {
  return days.map((d) => log.reduce((n, x) => n + (x.day === d ? x.seconds : 0), 0));
}

/** 1:05:09, or 05:09.3 with tenths. */
export function face(ms: number, tenths = false): string {
  const s = Math.floor(ms / 1000);
  const two = (v: number) => String(v).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ""}${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}${tenths ? `.${Math.floor((ms % 1000) / 100)}` : ""}`;
}
/** A countdown is over only when it shows zero. */
export const faceLeft = (ms: number) => face(Math.ceil(ms / 1000) * 1000);

/** Laps are kept as the time shown when each was pressed, the newest first. */
export function laps(at: number[]): { total: number; split: number; mark: "" | "fast" | "slow" }[] {
  const split = at.map((t, i) => t - (at[i + 1] ?? 0));
  const [a, b] = split.length > 2 ? [Math.min(...split), Math.max(...split)] : [-1, -1];
  return at.map((total, i) => ({ total, split: split[i], mark: a === b ? "" : split[i] === a ? "fast" : split[i] === b ? "slow" : "" }));
}
