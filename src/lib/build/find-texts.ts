/*
 * Are any of these texts in this code? For the check that a course's lessons are files and not part of the Worker
 * (scripts/cf/no-lessons.ts). Tens of thousands of texts against tens of megabytes, so one pass with a set of beginnings.
 */
const LEN = 32;

/** The longest part of every text without quotes, backslashes or line ends, which code writes in several ways. */
export function needles(value: unknown, out = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    const part = value.split(/["'`\\\r\n$<>&]/).reduce((a, b) => (b.trim().length > a.length ? b.trim() : a), "");
    if (part.length >= LEN) out.add(part);
  } else if (Array.isArray(value)) for (const v of value) needles(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) needles(v, out);
  return out;
}

/** Code with its \uXXXX written out: a minifier may write Bangla either way. */
export const plain = (code: string) => code.replace(/\\u\{?([0-9a-fA-F]{4})\}?/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));

export function found(code: string, texts: Iterable<string>): string[] {
  const text = plain(code);
  const starts = new Map<string, string[]>();
  const first = new Uint8Array(1 << 20);
  const at = (s: string, i: number) => ((s.charCodeAt(i) * 31 + s.charCodeAt(i + 1)) * 31 + s.charCodeAt(i + 2)) & 0xfffff;
  for (const t of texts) {
    const s = t.slice(0, LEN);
    starts.set(s, [...(starts.get(s) ?? []), t]);
    first[at(s, 0)] = 1;
  }
  const out = new Set<string>();
  for (let i = 0; i + LEN <= text.length; i++) {
    if (!first[at(text, i)]) continue;
    for (const t of starts.get(text.slice(i, i + LEN)) ?? []) if (text.startsWith(t, i)) out.add(t);
  }
  return [...out];
}
