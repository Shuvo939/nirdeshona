/*
 * What a feed card shows from a post's Markdown: its pictures (cover first, then images in the
 * text, up to five) and a plain-text preview of the opening.
 */

const IMG = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

export function postImages(body: string, cover: string | null, max = 5): string[] {
  const out: string[] = [];
  const add = (u: string | null | undefined) => {
    if (!u || out.includes(u) || out.length >= max) return;
    if (!/^(https?:\/\/|\/)/.test(u)) return;
    out.push(u);
  };
  add(cover);
  for (const m of body.matchAll(IMG)) add(m[1]);
  return out;
}

/** The opening of the post as plain text: no Markdown marks, tables, code, images or exercises. */
export function postPreview(body: string, max = 700): string {
  const text = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/:::[\s\S]*?:::/g, " ")
    .replace(IMG, " ")
    .split("\n")
    .filter((l) => !/^\s*\|/.test(l) && !/^\s*(-{3,}|\*{3,})\s*$/.test(l))
    .map((l) => l.replace(/^\s{0,3}#{1,6}\s+/, "").replace(/^\s*>\s?/, "").replace(/^\s*([-*+]|\d+[.)])\s+/, "• "))
    .join("\n")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(\S(?:.*?\S)?)\1/g, "$2")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const at = Math.max(cut.lastIndexOf(" "), cut.lastIndexOf("\n"));
  return `${cut.slice(0, at > max * 0.6 ? at : max).trimEnd()}…`;
}
