/*
 * Database autopilot — the rules. Pure: signals + settings in, a compute size out, with the
 * reasons. The AI review (./run.ts) may only pick between this answer and its neighbours, and
 * everything is clamped to the owner's limits here, so a bad model answer can't do harm.
 */

export const CU_LADDER = [0.25, 0.5, 1, 2, 3, 4, 6, 8, 10, 12, 16] as const;
/** Neon: the max may be at most this many CU above the min (sizes above 8 need a raised min). */
export const MAX_RANGE_CU = 8;

export type AutopilotMode = "off" | "suggest" | "auto";

export type AutopilotSettings = {
  mode: AutopilotMode;
  /** Smallest size at any time (Neon's minimum is 0.25). */
  floorCu: number;
  /** Largest size on an ordinary day. */
  baseMaxCu: number;
  /** Never above this, whatever happens. */
  ceilingCu: number;
  /** Smallest size while a live exam runs (no cold start, no scaling lag). */
  examMinCu: number;
  /** Monthly Neon budget in USD; null = no budget. */
  budgetUsd: number | null;
  /** A live exam may go over the budget cap. */
  examProtection: boolean;
  /** Let the AI review a change before it is made. */
  useAi: boolean;
  /** 01:00–07:00 Dhaka with no exam: back to the everyday size. */
  quietHours: boolean;
};

export const DEFAULT_SETTINGS: AutopilotSettings = {
  mode: "suggest",
  floorCu: 0.25,
  baseMaxCu: 1,
  ceilingCu: 2,
  examMinCu: 0.5,
  budgetUsd: 25,
  examProtection: true,
  useAi: true,
  quietHours: true,
};

export type ScheduledExam = { id: string; startsAt: string; endsAt: string | null; durationMinutes: number; expected: number | null };

export type Signals = {
  at: string;
  compute: { id: string; branch: string; state: string; minCu: number; maxCu: number; suspendSeconds: number } | null;
  /** Average CU used in each of the last full hours (oldest first); null on plans without the billing API. */
  cuHourly: number[] | null;
  /** Requests per minute to the site over the last 15 minutes. */
  rpm: number | null;
  /** Durable Object requests per minute (live-exam autosaves) over the last 15 minutes. */
  doRpm: number | null;
  exams: ScheduledExam[];
  /** This period's Neon bill so far and where it is heading. */
  spentUsd: number | null;
  projectedUsd: number | null;
  lastChangeAt: string | null;
  holdUntil: string | null;
};

export type Decision = {
  minCu: number;
  maxCu: number;
  change: boolean;
  direction: "up" | "down" | "same" | "mixed";
  reasons: string[];
  /** Options the AI review may choose from (the rule's answer is first). */
  options: { minCu: number; maxCu: number }[];
};

/** Thresholds, exported for the page's explanations and for tests. */
export const RULES = {
  examLeadMin: 45,
  examTailMin: 15,
  busyRpm: 600,
  liveDoRpm: 200,
  highUtil: 0.75,
  keepUtil: 0.5,
  lowUtil: 0.35,
  downCooldownMin: 60,
} as const;

const idx = (cu: number) => {
  const i = CU_LADDER.findIndex((v) => v >= cu - 1e-9);
  return i < 0 ? CU_LADDER.length - 1 : i;
};
export const stepUp = (cu: number): number => CU_LADDER[Math.min(CU_LADDER.length - 1, idx(cu) + 1)];
export const stepDown = (cu: number): number => CU_LADDER[Math.max(0, idx(cu) - 1)];
const snap = (cu: number): number => CU_LADDER[idx(cu)];

/** Hour of the day in Dhaka (UTC+6, no DST). */
const dhakaHour = (d: Date) => (d.getUTCHours() + 6) % 24;

/**
 * The size a live exam needs for this many students at once. Each running attempt saves to its
 * Durable Object; Postgres sees a student at start and at submission, so the database load grows
 * slowly with the crowd (the 20,000-student load test of 11 Dec used about 0.5 CU on average).
 * The minimum is raised too, so the first wave doesn't wait for autoscaling.
 */
export function examSize(students: number): { minCu: number; maxCu: number } {
  if (students >= 50_000) return { minCu: 3, maxCu: 8 };
  if (students >= 30_000) return { minCu: 2, maxCu: 6 };
  if (students >= 15_000) return { minCu: 2, maxCu: 4 };
  if (students >= 5_000) return { minCu: 1, maxCu: 4 };
  if (students >= 2_000) return { minCu: 1, maxCu: 2 };
  if (students >= 300) return { minCu: 0.5, maxCu: 2 };
  return { minCu: 0.5, maxCu: 1 };
}

/**
 * Connections Hyperdrive may open to the database at this size: Neon allows about 450 per CU
 * (0.25 CU → ~104), and we keep a fifth free for jobs, migrations and the console.
 * Between 5 and 1,500 (Hyperdrive's range on Workers Paid; its default is 60).
 */
export const poolFor = (cu: number) => Math.max(5, Math.min(1500, Math.floor(cu * 450 * 0.8)));

/** Students taking an exam right now, read from the autosaves (each one syncs every 2.5 s). */
export const liveStudents = (doRpm: number | null) => (doRpm == null ? 0 : Math.round(doRpm / 24));

/** Every scheduled live exam whose window (with lead and tail) contains `now`. */
export function examsNow(exams: ScheduledExam[], now: Date) {
  const t = now.getTime();
  return exams.filter((e) => {
    const start = new Date(e.startsAt).getTime();
    const end = (e.endsAt ? new Date(e.endsAt).getTime() : start) + e.durationMinutes * 60_000;
    return t >= start - RULES.examLeadMin * 60_000 && t <= end + RULES.examTailMin * 60_000;
  });
}

export function examWindow(exams: ScheduledExam[], now: Date) {
  const t = now.getTime();
  return exams.find((e) => {
    const start = new Date(e.startsAt).getTime();
    // The window lets attempts start until endsAt; the last one runs for durationMinutes more.
    const end = (e.endsAt ? new Date(e.endsAt).getTime() : start) + e.durationMinutes * 60_000;
    return t >= start - RULES.examLeadMin * 60_000 && t <= end + RULES.examTailMin * 60_000;
  });
}

export function decide(s: Signals, set: AutopilotSettings): Decision {
  const now = new Date(s.at);
  const cur = s.compute;
  const reasons: string[] = [];
  const floor = snap(Math.max(0.25, set.floorCu));
  const ceiling = snap(Math.max(floor, set.ceilingCu));
  const base = Math.min(ceiling, snap(Math.max(floor, set.baseMaxCu)));
  if (!cur) return { minCu: floor, maxCu: base, change: false, direction: "same", reasons: ["The database compute couldn't be read; nothing changed."], options: [] };

  let min = floor;
  let max = base;

  // 1. Live exams: big enough before the first student arrives, sized for the expected crowd
  //    (all exams in their window together), or for the crowd actually saving answers now.
  const running = examsNow(s.exams, now);
  const exam = running[0] ?? null;
  const expected = running.reduce((n, e) => n + (e.expected ?? 0), 0);
  const live = liveStudents(s.doRpm);
  const crowd = Math.max(expected, live);
  const examOn = running.length > 0 || live >= 300;
  if (examOn) {
    const need = examSize(crowd);
    min = Math.max(min, snap(set.examMinCu), Math.min(ceiling, need.minCu));
    max = Math.max(max, Math.min(ceiling, need.maxCu));
    const starts = exam ? new Date(exam.startsAt).getTime() - now.getTime() : 0;
    const who = crowd ? ` (about ${crowd.toLocaleString("en")} students)` : "";
    reasons.push(
      exam && starts > 0
        ? `A live exam starts in ${Math.round(starts / 60_000)} min${who}: warming up to ${min}–${max} CU.`
        : exam
          ? `A live exam is running${who}: ${min}–${max} CU.`
          : `About ${live.toLocaleString("en")} students are taking exams right now: ${min}–${max} CU.`,
    );
    if (need.maxCu > ceiling) reasons.push(`This crowd would need up to ${need.maxCu} CU, but the ceiling is ${ceiling} CU.`);
  }

  // 2. Measured load: how much of the current maximum the database used in the last hour.
  const lastHour = s.cuHourly?.at(-1);
  const util = lastHour != null && cur.maxCu > 0 ? lastHour / cur.maxCu : null;
  if (util != null && util >= RULES.highUtil) {
    max = Math.max(max, stepUp(cur.maxCu));
    reasons.push(`The database used ${Math.round(util * 100)}% of its ${cur.maxCu} CU maximum in the last hour.`);
  } else if (util != null && util >= RULES.keepUtil && cur.maxCu > max) {
    max = cur.maxCu;
    reasons.push(`Still busy (${Math.round(util * 100)}% of the maximum): keeping ${cur.maxCu} CU.`);
  }

  // 3. Traffic right now (the hourly figures lag about an hour).
  if (s.doRpm != null && s.doRpm >= RULES.liveDoRpm && live < 300) {
    min = Math.max(min, snap(set.examMinCu));
    max = Math.max(max, Math.min(ceiling, stepUp(base)));
    reasons.push(`Many exam answers are being saved (${Math.round(s.doRpm)}/min).`);
  }
  if (s.rpm != null && s.rpm >= RULES.busyRpm) {
    max = Math.max(max, Math.min(ceiling, stepUp(base)));
    reasons.push(`Heavy traffic: ${Math.round(s.rpm)} requests a minute.`);
  }

  // 4. Owner's limits.
  max = Math.min(ceiling, max);
  min = Math.min(min, max);

  // 5. Budget.
  if (set.budgetUsd != null && s.projectedUsd != null && s.projectedUsd > set.budgetUsd) {
    if (examOn && set.examProtection) reasons.push(`The bill is heading for $${s.projectedUsd.toFixed(2)} (budget $${set.budgetUsd}), but a live exam comes first.`);
    else if (max > base) {
      max = base;
      min = Math.min(min, max);
      reasons.push(`The bill is heading for $${s.projectedUsd.toFixed(2)}, over the $${set.budgetUsd} budget: holding at ${base} CU.`);
    }
  }

  // 6. Night.
  const night = set.quietHours && !examOn && dhakaHour(now) >= 1 && dhakaHour(now) < 7;
  if (night && (util == null || util < RULES.keepUtil) && (s.rpm == null || s.rpm < RULES.busyRpm)) {
    if (max > base) reasons.push("Quiet hours in Dhaka: back to the everyday size.");
    max = Math.min(max, base);
    min = Math.min(min, max);
  }

  // 7. Going down slowly: one step at a time, not soon after a change, and only when it's quiet.
  const recent = s.lastChangeAt && now.getTime() - new Date(s.lastChangeAt).getTime() < RULES.downCooldownMin * 60_000;
  const quiet = !s.cuHourly || s.cuHourly.slice(-2).every((v) => v / Math.max(cur.maxCu, 0.25) < RULES.lowUtil);
  if (max < cur.maxCu) {
    if (recent || !quiet) {
      max = cur.maxCu;
      reasons.push(recent ? "Changed less than an hour ago: not scaling down yet." : "Not quiet enough yet to scale down.");
    } else max = Math.max(max, stepDown(cur.maxCu));
  }
  if (min < cur.minCu && (recent || examOn)) min = cur.minCu;
  if (min < cur.minCu) min = Math.max(min, stepDown(cur.minCu));
  min = Math.min(min, max);

  // Neon refuses a range wider than 8 CU: past 8.25 CU max, the min comes up with it.
  if (max - min > MAX_RANGE_CU) {
    min = snap(max - MAX_RANGE_CU);
    reasons.push(`Neon allows a range of at most ${MAX_RANGE_CU} CU: the minimum is ${min} CU while the maximum is ${max} CU.`);
  }

  // 8. A manual change wins for a while.
  if (s.holdUntil && new Date(s.holdUntil).getTime() > now.getTime()) {
    return {
      minCu: cur.minCu,
      maxCu: cur.maxCu,
      change: false,
      direction: "same",
      reasons: [`Changed by hand: the autopilot waits until ${new Date(s.holdUntil).toISOString()}.`],
      options: [],
    };
  }

  const up = min > cur.minCu || max > cur.maxCu;
  const down = min < cur.minCu || max < cur.maxCu;
  const change = up || down;
  if (!change && reasons.length === 0) reasons.push(`Everything normal: ${cur.minCu}–${cur.maxCu} CU fits.`);

  // What the AI may choose instead: keep as is, or the rule's answer one step softer.
  const options = [{ minCu: min, maxCu: max }];
  // Before or during a live exam, growing is not up for review: the students come first.
  if (change && !(examOn && up)) {
    options.push({ minCu: cur.minCu, maxCu: cur.maxCu });
    if (up && max > cur.maxCu && stepDown(max) > cur.maxCu) options.push({ minCu: min, maxCu: stepDown(max) });
    if (down && max < cur.maxCu) options.push({ minCu: Math.min(min, cur.maxCu), maxCu: cur.maxCu });
  }
  return { minCu: min, maxCu: max, change, direction: up && down ? "mixed" : up ? "up" : down ? "down" : "same", reasons, options: dedupe(options) };
}

function dedupe(list: { minCu: number; maxCu: number }[]) {
  const seen = new Set<string>();
  return list.filter((o) => {
    const k = `${o.minCu}-${o.maxCu}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Keep stored settings inside sane bounds. */
export function cleanSettings(v: Partial<AutopilotSettings> | null | undefined): AutopilotSettings {
  const s = { ...DEFAULT_SETTINGS, ...(v ?? {}) };
  const floorCu = snap(Math.max(0.25, Number(s.floorCu) || 0.25));
  const ceilingCu = snap(Math.max(floorCu, Number(s.ceilingCu) || 2));
  return {
    mode: s.mode === "off" || s.mode === "auto" ? s.mode : "suggest",
    floorCu,
    ceilingCu,
    baseMaxCu: Math.min(ceilingCu, snap(Math.max(floorCu, Number(s.baseMaxCu) || 1))),
    examMinCu: Math.min(ceilingCu, snap(Math.max(floorCu, Number(s.examMinCu) || 0.5))),
    budgetUsd: s.budgetUsd == null || !Number.isFinite(Number(s.budgetUsd)) || Number(s.budgetUsd) <= 0 ? null : Math.round(Number(s.budgetUsd)),
    examProtection: s.examProtection !== false,
    useAi: s.useAi !== false,
    quietHours: s.quietHours !== false,
  };
}
