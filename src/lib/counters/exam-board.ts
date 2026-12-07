import "server-only";

import { safe, stub } from "./index";

export type BoardRow = { user: string; attempt: string; name: string; image: string | null; score: number; max: number; time_ms: number };
type ExamBoardStub = {
  status(): Promise<{ seeded: boolean; seeding: boolean }>;
  claimSeed(): Promise<boolean>;
  seed(rows: BoardRow[]): Promise<boolean>;
  record(rows: BoardRow[]): Promise<boolean>;
  top(limit: number): Promise<BoardRow[] | null>;
  rank(userId: string, score: number, timeMs: number): Promise<{ better: number; others: number } | null>;
  started(): Promise<boolean>;
  submitted(n: number): Promise<boolean>;
  live(): Promise<{ started: number; submitted: number; active: number; ranked: number | null }>;
  reset(): Promise<boolean>;
};

export const board = (examId: string) => stub<ExamBoardStub>("EXAM_BOARD", examId);
export const boardAvailable = (examId: string) => board(examId) !== null;
export const boardStatus = (examId: string) => safe(() => board(examId)?.status(), "exam.status");
export const claimBoardSeed = (examId: string) => safe(() => board(examId)?.claimSeed(), "exam.claim");
export const seedBoard = (examId: string, rows: BoardRow[]) => safe(() => board(examId)?.seed(rows), "exam.seed");
export const recordResults = (examId: string, rows: BoardRow[]) => (rows.length ? safe(() => board(examId)?.record(rows), "exam.record") : Promise.resolve(null));
export const boardTop = (examId: string, limit: number) => safe(() => board(examId)?.top(limit), "exam.top");
export const boardRank = (examId: string, userId: string, score: number, timeMs: number) => safe(() => board(examId)?.rank(userId, score, timeMs), "exam.rank");
export const examStarted = (examId: string) => safe(() => board(examId)?.started(), "exam.started");
export const examSubmitted = (examId: string, n: number) => (n ? safe(() => board(examId)?.submitted(n), "exam.submitted") : Promise.resolve(null));
export const examLive = (examId: string) => safe(() => board(examId)?.live(), "exam.live");
