/* Which script a text is in. Alone here: the browser uses it too, without the checks around it. */
const BANGLA = /[ঀ-৿]/g;
const LETTERS = /[\p{L}]/gu;

/** Share of letters in Bengali script (null when there are too few letters to tell, e.g. a sum). */
export function banglaShare(text: string): number | null {
  const letters = text.match(LETTERS)?.length ?? 0;
  if (letters < 6) return null;
  return (text.match(BANGLA)?.length ?? 0) / letters;
}
