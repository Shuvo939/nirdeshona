import { drill, pieces, within, type Lang } from "./typing";
import { LETTERS, WORDS, type Stage } from "./typing-words";

const JOINED = /\u09cd/;
const REF = /\u09b0\u09cd|\u09cd\u09b0|\u09cd\u09af/;
/** The words of a stage. */
export function stageWords(lang: Lang, stage: Stage): string[] {
  const all = [...new Set(WORDS[lang])];
  if (lang === "en") return LETTERS[stage] ? within(all, LETTERS[stage]).filter((w) => w.length > 1) : all;
  const plain = all.filter((w) => !JOINED.test(w));
  if (stage === "plain") return plain.filter((w) => !/[\u09c1-\u09cc\u0981-\u0983\u09ce]/.test(w)); // letters, and the two commonest signs
  if (stage === "signs") return plain.filter((w) => /[\u09c1-\u09cc]/.test(w));
  if (stage === "ref") return all.filter((w) => REF.test(w));
  if (stage === "joined") return all.filter((w) => JOINED.test(w) && !REF.test(w));
  return all;
}
export function stageText(lang: Lang, stage: Stage, count: number, seed: number): string {
  const w = drill(stageWords(lang, stage), [], lang, count, seed);
  // Capitals and stops: short sentences of the same words.
  if (stage === "capitals") return w.map((x, i) => (i % 6 === 0 ? x[0].toUpperCase() + x.slice(1) : x) + (i % 6 === 5 ? "." : i % 6 === 2 ? "," : "")).join(" ").replace(/[,.]?$/, ".");
  return w.join(" ");
}
/** A lesson made of the letters someone gets wrong or is slow at. */
export const weakText = (lang: Lang, letters: string[], count: number, seed: number) => drill([...new Set(WORDS[lang])], letters, lang, count, seed).join(" ");
/** The pieces the word bank can practise. */
export const known = (lang: Lang) => new Set(WORDS[lang].flatMap((w) => pieces(w, lang)));
