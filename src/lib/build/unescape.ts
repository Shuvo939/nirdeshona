/**
 * esbuild (OpenNext's server bundle) writes every non-ASCII character as \uXXXX, so each Bengali
 * letter costs 6 bytes instead of 3 and the Worker has more source to parse at startup.
 * This turns ঀ–৿ (Bengali) and ‌ / ‍ (ZWNJ / ZWJ, used in Bengali text) back
 * into the characters themselves. Any other escape — including an escaped backslash (\\u09…, which
 * is the text "\u09…", not a letter) — is copied unchanged. The result means the same JavaScript
 * in strings, templates and regular expressions.
 */
export function unescapeBengali(src: string): { code: string; replaced: number } {
  const out: string[] = [];
  let last = 0;
  let replaced = 0;
  for (let i = 0; i < src.length; i++) {
    if (src.charCodeAt(i) !== 92 /* \ */) continue;
    if (src[i + 1] === "u") {
      const hex = src.slice(i + 2, i + 6);
      if (/^(?:09[0-9a-fA-F]{2}|200[cdCD])$/.test(hex)) {
        out.push(src.slice(last, i), String.fromCharCode(parseInt(hex, 16)));
        last = i + 6;
        i += 5;
        replaced++;
        continue;
      }
    }
    i++; // skip the escaped character (handles \\ and \")
  }
  out.push(src.slice(last));
  return { code: out.join(""), replaced };
}
