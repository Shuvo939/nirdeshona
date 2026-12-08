/*
 * Markdown helpers for machine translation (pure, no network).
 *
 * Parts a model must not touch — code, exercise embeds, image keys, link targets, raw URLs — are
 * swapped for numbered placeholders before the text is sent and put back afterwards. If a
 * placeholder comes back missing or duplicated the translation is rejected rather than saved broken.
 */

export type Protected = { text: string; tokens: string[] };

const token = (i: number) => `⟦${i}⟧`;

const PATTERNS: RegExp[] = [
  /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?\n\1[ \t]*$/gm, // fenced code blocks
  /^::[a-z][\w-]*\[[^\]\n]*\][^\n]*$/gm, // block directives, e.g. ::exercise[slug]
  /`[^`\n]+`/g, // inline code
  /!\[[^\]\n]*\]\((?:[^()\n]|\([^()\n]*\))*\)/g, // images: alt text stays with the key (usually empty or a file name)
  /\]\((?:[^()\n]|\([^()\n]*\))+\)/g, // link targets: "](url)" — the link text before it is translated
  /<https?:\/\/[^>\s]+>/g, // autolinks
  /https?:\/\/[^\s)<>\]]+/g, // bare URLs
];

/** Replaces untranslatable parts with ⟦n⟧ placeholders. */
export function protect(md: string): Protected {
  const tokens: string[] = [];
  let text = md.replace(/\r\n/g, "\n");
  for (const re of PATTERNS) {
    text = text.replace(re, (m) => {
      tokens.push(m);
      return token(tokens.length - 1);
    });
  }
  return { text, tokens };
}

/** Puts the placeholders back. Null when any is missing, repeated or unknown. */
export function restore(text: string, tokens: string[]): string | null {
  // A later pattern can swallow an earlier placeholder (inline code inside a link target), so a
  // placeholder may live inside another token: count across the text and the tokens together.
  const seen = new Map<number, number>();
  for (const src of [text, ...tokens]) for (const m of src.matchAll(/⟦(\d+)⟧/g)) seen.set(Number(m[1]), (seen.get(Number(m[1])) ?? 0) + 1);
  if (seen.size !== tokens.length) return null;
  for (let i = 0; i < tokens.length; i++) if (seen.get(i) !== 1) return null;
  let out = text;
  for (let pass = 0; pass < 4 && /⟦\d+⟧/.test(out); pass++) out = out.replace(/⟦(\d+)⟧/g, (_m, n) => tokens[Number(n)] ?? "");
  return out;
}

/**
 * Splits Markdown into pieces of at most `max` characters at blank lines, preferring to start a
 * new piece at a heading. A single block longer than `max` is kept whole (never cut mid-paragraph).
 */
export function chunk(md: string, max = 4000): string[] {
  const blocks = md.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: string[] = [];
  let cur: string[] = [];
  let len = 0;
  for (const b of blocks) {
    const isHeading = /^#{1,6}\s/.test(b);
    const tooBig = len + b.length + 2 > max;
    const headingBreak = isHeading && len > max * 0.6;
    if (cur.length && (tooBig || headingBreak)) {
      out.push(cur.join("\n\n"));
      cur = [];
      len = 0;
    }
    cur.push(b);
    len += b.length + 2;
  }
  if (cur.length) out.push(cur.join("\n\n"));
  return out.filter((c) => c.trim());
}
