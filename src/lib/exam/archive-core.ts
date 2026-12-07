/*
 * Pure parts of the attempt archive (lib/exam/archive.ts): retention rules, file names,
 * checksums and the file format. No database or R2 here, so they are unit-tested.
 */

export const ARCHIVE_FORMAT = 1;
/** Practice attempt details move to R2 after this many days; live ones after LIVE_DAYS. */
export const PRACTICE_DAYS = 90;
export const LIVE_DAYS = 365;

export type ArchivedAnswer = {
  id: string;
  questionId: string;
  response: unknown;
  savedAt: string;
  score: number | null;
  maxScore: number;
  status: string;
  gradedBy: string | null;
  feedback: string | null;
  timeSpentMs: number;
  flagged: boolean;
};

export type ArchiveFile = {
  format: typeof ARCHIVE_FORMAT;
  attemptId: string;
  examId: string;
  userId: string;
  archivedAt: string;
  answers: ArchivedAnswer[];
  /** Every grading result and teacher review of these answers, as stored (provider, model, prompt version, rubric). */
  gradingResults: Record<string, unknown>[];
  gradingReviews: Record<string, unknown>[];
};

/** The submitted-before cutoffs for each exam mode. */
export function cutoffs(now: Date): { practice: Date; live: Date } {
  return {
    practice: new Date(now.getTime() - PRACTICE_DAYS * 86_400_000),
    live: new Date(now.getTime() - LIVE_DAYS * 86_400_000),
  };
}

/** Is this attempt old enough to archive? */
export function isDue(mode: "live" | "practice", submittedAt: Date | null, now: Date): boolean {
  if (!submittedAt) return false;
  const c = cutoffs(now);
  return submittedAt.getTime() < (mode === "live" ? c.live : c.practice).getTime();
}

/** attempts/<year>/<month>/<attempt id>.json, by submission month (UTC). */
export function archiveKey(attemptId: string, submittedAt: Date): string {
  const y = submittedAt.getUTCFullYear();
  const m = String(submittedAt.getUTCMonth() + 1).padStart(2, "0");
  return `attempts/${y}/${m}/${attemptId}.json`;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Parse and check an archive file against the attempt it should belong to. Throws on any mismatch. */
export async function parseArchive(text: string, expected: { attemptId: string; sha256: string }): Promise<ArchiveFile> {
  const sum = await sha256Hex(text);
  if (sum !== expected.sha256) throw new Error(`archive checksum mismatch for ${expected.attemptId}`);
  const file = JSON.parse(text) as ArchiveFile;
  if (file.format !== ARCHIVE_FORMAT) throw new Error(`unknown archive format ${String(file.format)}`);
  if (file.attemptId !== expected.attemptId) throw new Error(`archive belongs to ${file.attemptId}, not ${expected.attemptId}`);
  if (!Array.isArray(file.answers)) throw new Error("archive has no answers list");
  return file;
}

/** An answer is final when nothing can still change its score. */
export function allFinal(answers: { status: string }[]): boolean {
  return answers.every((a) => a.status === "graded" || a.status === "unanswered");
}
