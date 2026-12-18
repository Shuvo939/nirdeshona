import type { QuestionDisplay } from "@/lib/db/schema";

import type { QuestionType } from "./question-input";

/* Editor state for questions (shared by the server page and the client form). */

export type Criterion = { name: string; maxScore: number };
export type Rubric = { modelAnswer: string; keyPoints: string; criteria: Criterion[]; acceptedAlternatives: string; deductions: string };
export type Key = { accepted: string; patterns: string; numericValue: string; tolerance: string; caseSensitive: boolean; partialCredit: boolean; gapNotes?: string[]; gapMarks?: number[] };
export type Option = { id?: string; text: string; isCorrect: boolean; matchKey: string; explanation?: string };
export type PartType = "written" | "short_answer" | "grammar" | "fill_blank" | "numeric" | "mcq_single" | "true_false" | "matching";
export const PART_TYPES: PartType[] = ["written", "short_answer", "grammar", "fill_blank", "numeric", "mcq_single", "true_false", "matching"];
export type Part = { id?: string; partLabel: string; type: PartType; stem: string; marks: number; evaluation: "rule" | "ai" | "hybrid" | "manual"; rubric: Rubric; key: Key; options: Option[]; display?: QuestionDisplay | null };

export type Source = { id?: string; kind: "past_paper" | "book" | "ai" | "teacher"; authority: string; exam: string; year: string; paperRef: string; fileKey: string; page: string; note: string; verified: boolean; verifiedBy?: string | null };

export type QuestionInitial = {
  id?: string;
  type: QuestionType;
  evaluation: "rule" | "ai" | "hybrid" | "manual";
  language: "bn" | "en";
  levelId: string | null;
  subjectId: string | null;
  chapterId: string | null;
  topic: string;
  stem: string;
  marks: number;
  negativeMarks: number;
  difficulty: "easy" | "medium" | "hard";
  board: string;
  examYear: string;
  explanation: string;
  status: "draft" | "ai_checked" | "review" | "active" | "rejected" | "retired";
  sources: Source[];
  options: Option[];
  key: Key;
  rubric: Rubric;
  parts: Part[];
  display: QuestionDisplay | null;
};

export const emptyKey = (): Key => ({ accepted: "", patterns: "", numericValue: "", tolerance: "0", caseSensitive: false, partialCredit: true });
export const emptyRubric = (): Rubric => ({ modelAnswer: "", keyPoints: "", criteria: [], acceptedAlternatives: "", deductions: "" });

export function blankQuestion(): QuestionInitial {
  return {
    type: "mcq_single",
    evaluation: "rule",
    language: "bn",
    levelId: null,
    subjectId: null,
    chapterId: null,
    topic: "",
    stem: "",
    marks: 1,
    negativeMarks: 0,
    difficulty: "medium",
    board: "",
    examYear: "",
    explanation: "",
    status: "active",
    options: [
      { text: "", isCorrect: true, matchKey: "" },
      { text: "", isCorrect: false, matchKey: "" },
      { text: "", isCorrect: false, matchKey: "" },
      { text: "", isCorrect: false, matchKey: "" },
    ],
    key: emptyKey(),
    sources: [],
    rubric: emptyRubric(),
    parts: [],
    display: null,
  };
}

