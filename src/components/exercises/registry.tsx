"use client";

import { lazy, type ComponentType } from "react";

import type { Kind } from "@/lib/exercises/model";

import type { BlockProps } from "./types";

/* One small chunk per block type, loaded only when a page shows that type. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyBlock = ComponentType<BlockProps<any>>;
const pick = <M,>(load: () => Promise<M>, name: keyof M) => lazy(() => load().then((m) => ({ default: m[name] as unknown as AnyBlock })));

export const BLOCKS: Record<Kind, AnyBlock> = {
  choice: pick(() => import("./blocks/choice"), "ChoiceBlock"),
  true_false: pick(() => import("./blocks/choice"), "TrueFalseBlock"),
  blanks: pick(() => import("./blocks/blanks"), "BlanksBlock"),
  drag_words: pick(() => import("./blocks/blanks"), "DragWordsBlock"),
  mark_words: pick(() => import("./blocks/mark-words"), "MarkWordsBlock"),
  matching: pick(() => import("./blocks/matching"), "MatchingBlock"),
  ordering: pick(() => import("./blocks/ordering"), "OrderingBlock"),
  grouping: pick(() => import("./blocks/grouping"), "GroupingBlock"),
  short_answer: pick(() => import("./blocks/text-answer"), "ShortAnswerBlock"),
  numeric: pick(() => import("./blocks/text-answer"), "NumericBlock"),
  summary: pick(() => import("./blocks/summary"), "SummaryBlock"),
  flashcards: pick(() => import("./blocks/flashcards"), "FlashcardsBlock"),
  memory: pick(() => import("./blocks/memory"), "MemoryBlock"),
  write_compare: pick(() => import("./blocks/write-compare"), "WriteCompareBlock"),
  set: pick(() => import("./blocks/set"), "SetBlock"),
  timeline: pick(() => import("./blocks/timeline"), "TimelineBlock"),
  hotspot: pick(() => import("./blocks/image"), "HotspotBlock"),
  labelling: pick(() => import("./blocks/image"), "LabellingBlock"),
  video: pick(() => import("./blocks/video"), "VideoBlock"),
};

/** Blocks that run their own flow and finish themselves (no "check" button). */
export const SELF_DRIVEN: ReadonlySet<Kind> = new Set<Kind>(["summary", "flashcards", "memory", "set", "timeline", "video"]);
