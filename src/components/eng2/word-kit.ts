import type { Card } from "@/lib/eng2/vocab";
import type { Run, Source } from "@/lib/eng2/word-practice";
import { formatNumber } from "@/lib/i18n/config";

/* What the parts of the synonym and antonym studio share (vocab-lab.tsx, word-test.tsx). */
export type Mine = {
  hard: ReadonlySet<string>;
  cards: Record<string, Card>;
  runs: Run[];
  /** Words answered: those known go a box up, those missed start again and join the hard ones. */
  learn: (got: { w: string; ok: boolean }[], run?: Omit<Run, "at">) => void;
  star: (w: string) => void;
};
export const SOURCE_NAMES: [Source, string][] = [["all", "সব"], ["board", "বোর্ডে এসেছে"], ["model", "কলেজ ও মডেলে"], ["often", "বারবার আসে"], ["hard", "আমার কঠিন"], ["new", "এখনো শিখিনি"]];
export const bn = (x: number) => formatNumber(x, "bn");
export const bigBtn = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95 disabled:opacity-40";
