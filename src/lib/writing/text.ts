/** Letters and digits only, lower case, with the place each one had: finds a quote whatever its spaces and punctuation. Pure. */
export function bareText(s: string): { text: string; at: number[] } {
  const at: number[] = [];
  let text = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    // Bangla vowel signs and the hasanta are marks (\p{M}): part of the word. The nukta is not: ড + ় and ড় are the same letter.
    if (!/[\p{L}\p{M}\p{N}]/u.test(ch) || ch === "\u09bc") continue;
    text += ({ "\u09dc": "\u09a1", "\u09dd": "\u09a2", "\u09df": "\u09af" } as Record<string, string>)[ch] ?? ch.toLowerCase()[0];
    at.push(i);
  }
  return { text, at };
}
