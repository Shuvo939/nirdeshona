/*
 * Starter bank planner (docs/QUESTION_BANK.md P7), pure. A "unit" is a chapter (when the subject has chapters in the
 * syllabus) or a whole subject. Its gap is the target minus what is active, waiting review or still being made.
 * A batch fills gaps in priority order (SSC, HSC, admission, job), the emptiest units first, and never queues
 * more than review can take: growth is limited by review capacity, not by generation.
 */

/** Top-level level slugs, in the order the starter bank fills them. */
export const STARTER_ORDER = ["ssc", "hsc", "admission", "job"] as const;
/** Decided (published or rejected) factory questions needed before the starter bank may spend. */
export const PILOT_MIN_DECIDED = 50;
/** About two AI calls (write + check) for every five questions. */
export const callsFor = (count: number) => Math.ceil(count / 5) * 2;

export type StarterUnit = {
  rank: number; // index in STARTER_ORDER
  subjectId: string;
  chapterId: string | null;
  target: number;
  active: number;
  waiting: number; // ai_checked + review
  pending: number; // asked for in queued / running jobs, not made yet
};

export const gapOf = (u: Pick<StarterUnit, "target" | "active" | "waiting" | "pending">) => Math.max(0, u.target - u.active - u.waiting - u.pending);

export type BatchLimits = {
  batch: number; // questions per job
  room: number; // review capacity left (reviewCap − waiting − pending)
  calls: number; // AI calls left today (Infinity = no cap)
  maxJobs: number;
};

export type PlannedJob = { subjectId: string; chapterId: string | null; count: number };

export function planBatch(units: StarterUnit[], l: BatchLimits): PlannedJob[] {
  const open = units
    .map((u) => ({ u, gap: gapOf(u), have: u.active + u.waiting + u.pending }))
    .filter((x) => x.gap > 0)
    // Priority level first; inside it, the unit with the smallest share of its target first.
    .sort((a, b) => a.u.rank - b.u.rank || a.have / a.u.target - b.have / b.u.target || b.gap - a.gap);
  const out: PlannedJob[] = [];
  let room = l.room;
  let calls = l.calls;
  for (const { u, gap } of open) {
    if (out.length >= l.maxJobs) break;
    let count = Math.min(l.batch, gap, room);
    while (count > 0 && callsFor(count) > calls) count -= 5;
    if (count < 5 && count < gap) break; // too little room or budget left for a useful job
    if (count <= 0) break;
    out.push({ subjectId: u.subjectId, chapterId: u.chapterId, count });
    room -= count;
    calls -= callsFor(count);
  }
  return out;
}

/** English-medium subjects are generated in English; everything else in Bangla. */
export const languageFor = (subjectSlug: string): "bn" | "en" => (/english|ict-en|^eng/.test(subjectSlug) ? "en" : "bn");
