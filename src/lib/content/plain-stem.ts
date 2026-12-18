/**
 * A question stem as one plain line for lists: Markdown marks and escapes removed, blanks as
 * "____", images dropped; `$…$` maths kept as it is (render it with <MathText>).
 */
export function plainStem(md: string, max = 200): string {
  const parts = md.split(/(\$\$[^$]+?\$\$|\$[^$\n]+?\$)/g);
  const s = parts
    .map((p, i) =>
      i % 2
        ? p
        : p
            .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
            .replace(/\[\[\d{1,3}\]\]/g, "\u2063")
            .replace(/\[([^\]]*)\]\((?:color|mark):[a-z]+\)/g, "$1")
            .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
            .replace(/\\([\\`*_{}[\]()#+\-.!|<>~])/g, "$1")
            .replace(/(^|\s)#{1,6}\s/g, "$1")
            .replace(/\*\*|__|~~|`/g, "")
            .replace(/(^|\s)[*_](\S)/g, "$1$2")
            .replace(/(\S)[*_](?=\s|$)/g, "$1")
            .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
            .replace(/\|/g, " "),
    )
    .join("")
    .replace(/\u2063/g, "____")
    .replace(/\s+/g, " ")
    .trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}
