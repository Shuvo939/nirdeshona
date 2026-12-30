import type { Kit } from "./kit";

/**
 * The number a unit is shown with: always 1, 2, 3 …, whatever number it has in its keys. (English 2nd Paper's
 * keys start at m0; they are in learners' saved progress, so they stay as they are.)
 */
export const unitNo = (kit: Pick<Kit, "first">, n: number) => n - kit.first + 1;

/** "মডিউল ৩: Prepositions" or "Chapter 3 - …" → the name alone: lists number the modules themselves. */
export const moduleName = (title: string) => title.replace(/^\s*(?:মডিউল|অধ্যায়|অধ্যায়|Module|Chapter|Unit)\s*[০-৯\d]+\s*[:：.।–—-]\s*(?=\S)/i, "");
