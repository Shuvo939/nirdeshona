import type { Kit, KitPart } from "./kit";

/**
 * The number a unit is shown with: always 1, 2, 3 …, whatever number it has in its keys. (English 2nd Paper's
 * keys start at m0; they are in learners' saved progress, so they stay as they are.)
 */
export function unitNo(kit: Numbered, n: number, batch?: string | null): number {
  const part = partOfUnit(kit, n);
  if (!part) return n - kit.first + 1;
  return numbersOf(kit, part, batch).indexOf(n) + 1;
}
type Numbered = Pick<Kit, "first" | "parts" | "batches">;

export const partOfUnit = (kit: Numbered, n: number): KitPart | null => kit.parts?.find((p) => n >= p.from && n <= p.to) ?? null;

/** The units of a part as the learner's exam year has them. */
function numbersOf(kit: Numbered, part: KitPart, batch?: string | null): number[] {
  const order = (kit.batches?.find((b) => b.id === batch) ?? kit.batches?.[0])?.order.filter((n) => n >= part.from && n <= part.to) ?? [];
  const rest = Array.from({ length: part.to - part.from + 1 }, (_, i) => part.from + i).filter((n) => !order.includes(n));
  return [...order, ...rest];
}

/** Units as they are shown: by part, each part in the order of the learner's exam year. A course without parts stays as it is. */
export function inOrder<T extends { n: number }>(kit: Numbered, units: readonly T[], batch?: string | null): { part: KitPart | null; units: T[] }[] {
  if (!kit.parts) return [{ part: null, units: [...units] }];
  return kit.parts.map((part) => ({ part, units: numbersOf(kit, part, batch).flatMap((n) => units.filter((u) => u.n === n)) }));
}

/** "মডিউল ৩: Prepositions" or "Chapter 3 - …" → the name alone: lists number the modules themselves. */
export const moduleName = (title: string) => title.replace(/^\s*(?:মডিউল|অধ্যায়|অধ্যায়|Module|Chapter|Unit)\s*[০-৯\d]+\s*[:：.।–—-]\s*(?=\S)/i, "");
