import type { Locale } from "@/lib/i18n/config";

const BENGALI = /[\u0980-\u09FF]/gu;
const LATIN = /[A-Za-z]/g;

/**
 * Whether a comment actually needs a model. Text with no letters (emoji, numbers, a link) and
 * text already written in the target script (a "bn" comment typed in English) is kept as it is,
 * stored once like any translation, so no reader ever triggers an AI call for it.
 */
export function alreadyIn(text: string, to: Locale): boolean {
  const t = text.replace(/https?:\/\/\S+/g, " ").replace(/@[\w.-]+/g, " ");
  if (!/\p{L}/u.test(t)) return true;
  const bn = t.match(BENGALI)?.length ?? 0;
  const latin = t.match(LATIN)?.length ?? 0;
  return to === "en" ? bn === 0 : latin === 0;
}
