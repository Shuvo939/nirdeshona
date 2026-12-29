/*
 * How a quote stands on the page. The words lead: a short one is set large, a long one smaller. The ground is
 * one of four calm ones, chosen by topic, so a mixed list is not a pile of the same white cards.
 * The colours are in globals.css (.q-paper, .q-bloom, .q-leaf); "plain" is the site's own card.
 */
export type Ground = "plain" | "paper" | "bloom" | "leaf";

const GROUND: Record<string, Ground> = {
  literature: "paper", time: "paper", proverbs: "paper", learning: "paper",
  love: "bloom", friendship: "bloom", parents: "bloom", sorrow: "bloom",
  life: "leaf", homeland: "leaf", patience: "leaf", faith: "leaf",
};
export const groundOf = (topic: string | null): Ground => (topic && GROUND[topic]) || "plain";

/** Letters as the eye counts them: signs above and below a Bangla letter take no room of their own. */
const seen = (text: string) => text.replace(/\p{M}/gu, "").length;

const SIZES = {
  card: ["text-[1.7rem] leading-[1.5] sm:text-[2rem] sm:leading-[1.5]", "text-[1.35rem] leading-[1.65] sm:text-[1.6rem] sm:leading-[1.6]", "text-[1.15rem] leading-[1.75] sm:text-[1.25rem] sm:leading-[1.75]"],
  page: ["text-[2rem] leading-[1.5] sm:text-[2.6rem] sm:leading-[1.45]", "text-[1.6rem] leading-[1.6] sm:text-[2.1rem] sm:leading-[1.55]", "text-xl leading-[1.75] sm:text-2xl sm:leading-[1.75]"],
  full: ["text-4xl leading-[1.45] sm:text-6xl sm:leading-[1.4]", "text-[1.7rem] leading-[1.6] sm:text-4xl sm:leading-[1.55]", "text-xl leading-[1.75] sm:text-3xl sm:leading-[1.65]"],
} as const;
/** The classes of a quote's words, by its length and by where it stands. */
export function wordsClass(text: string, where: keyof typeof SIZES): string {
  const n = seen(text);
  // Verse of many short lines is tall, however few its letters.
  const lines = text.split("\n").length;
  return `whitespace-pre-line text-pretty font-quote ${SIZES[where][n <= 48 && lines < 3 ? 0 : n <= 130 && lines < 5 ? 1 : 2]}`;
}

/** What goes into a status or a post. */
export const captionOf = (q: { text: string; author: string }) => `${q.text}\n\n— ${q.author}`;
