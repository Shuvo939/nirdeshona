import type { Dict } from "@/lib/i18n/dict";
import type { Kind, ResponseOf, Result, Settings, ViewOf } from "@/lib/exercises/model";

export type ExerciseLabels = Dict["exercise"];

/**
 * Every block renders from the answer-free view and reports what the reader did.
 * After checking it gets the result (and the solution, when the author allows it).
 */
export type BlockProps<K extends Kind> = {
  view: ViewOf[K];
  response: ResponseOf[K] | null;
  onChange: (r: ResponseOf[K]) => void;
  /** Self-driven blocks (summary, flashcards, memory, set) finish themselves. */
  onComplete: (r: ResponseOf[K]) => void;
  result: Result | null;
  showSolution: boolean;
  locked: boolean;
  labels: ExerciseLabels;
  locale: "bn" | "en";
  settings: Settings;
  /** Full data, only for practice blocks (question sets check each question locally). */
  data?: unknown;
  id: string;
};
