import type { Block } from "../../types";

/** Lesson slug → what goes after the lesson's own blocks, and more common mistakes. */
export type ChapterDeep = Record<string, { blocks: Block[]; mistakes: string[] }>;
