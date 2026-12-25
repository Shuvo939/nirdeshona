import type { Question } from "../../questions";
import type { Block } from "../../types";

/**
 * More for a lesson, kept beside the chapter files: teaching blocks after the first block (`lead`)
 * or at the end (`tail`), and more practice questions of every kind (`checks`).
 */
export type More = { lead?: Block[]; tail?: Block[]; checks?: Question[] };
export type ChapterMore = Record<string, More>;
