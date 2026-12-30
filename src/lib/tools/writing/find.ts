/* Finding and replacing in a text, Bangla-aware. */

export type FindHow = { /** Capital and small letters differ. */ exact?: boolean; /** Only whole words. */ whole?: boolean; /** The search is a regular expression. */ regex?: boolean };
export type Hit = { from: number; to: number };

/** Some Bangla letters can be typed two ways that look the same (য় is one sign or two): both are found. */
const TWINS: [string, string][] = [
  ["\u09dc", "\u09a1\u09bc"],
  ["\u09dd", "\u09a2\u09bc"],
  ["\u09df", "\u09af\u09bc"],
  ["\u09cb", "\u09c7\u09be"],
  ["\u09cc", "\u09c7\u09d7"],
];

/** null: nothing to look for, or a broken expression. */
export function pattern(find: string, how: FindHow): RegExp | null {
  if (!find) return null;
  let src = find;
  if (!how.regex) {
    src = find.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&").replace(/\\-/g, "\\x2d");
    for (const [one, two] of TWINS) src = src.replaceAll(two, one);
    for (const [one, two] of TWINS) src = src.replaceAll(one, `(?:${one}|${two})`);
  }
  if (how.whole) src = `(?<![\\p{L}\\p{M}\\p{N}])(?:${src})(?![\\p{L}\\p{M}\\p{N}])`;
  try {
    return new RegExp(src, `gmu${how.exact ? "" : "i"}`);
  } catch {
    return null;
  }
}

const MOST = 5000;
export function hits(text: string, re: RegExp | null): Hit[] {
  const out: Hit[] = [];
  if (!re) return out;
  for (const m of text.matchAll(re)) {
    if (m[0]) out.push({ from: m.index, to: m.index + m[0].length });
    if (out.length >= MOST) break;
  }
  return out;
}

/** What a hit becomes: with an expression `$1` is its first group, else the words exactly as typed. */
const becomes = (text: string, re: RegExp, h: Hit, to: string, regex?: boolean) => {
  if (!regex) return to;
  let made = to;
  text.replace(re, (...a) => {
    const at = a.findLast((x) => typeof x === "number") as number;
    if (at === h.from) made = to.replace(/\$(\$|&|\d)/g, (_, k: string) => (k === "$" ? "$" : k === "&" ? (a[0] as string) : typeof a[+k] === "string" && +k > 0 ? (a[+k] as string) : ""));
    return a[0] as string;
  });
  return made;
};

export function replaceOne(text: string, re: RegExp, h: Hit, to: string, regex?: boolean): { text: string; end: number } {
  const made = becomes(text, re, h, to, regex);
  return { text: text.slice(0, h.from) + made + text.slice(h.to), end: h.from + made.length };
}

export function replaceAll(text: string, re: RegExp, to: string, regex?: boolean): string {
  // An empty hit (`x*`) would put the words between every two letters.
  return text.replace(re, (...a) => (!a[0] ? "" : regex ? to.replace(/\$(\$|&|\d)/g, (_, k: string) => (k === "$" ? "$" : k === "&" ? (a[0] as string) : typeof a[+k] === "string" && +k > 0 ? (a[+k] as string) : "")) : to));
}
