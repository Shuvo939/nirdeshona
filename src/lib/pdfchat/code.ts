/*
 * Program code in a page's text (pure). Reading a page as plain text loses the line starts, and with
 * them the meaning of Python and the shape of C or HTML: the place of each line puts them back.
 */

const CODE: RegExp[] = [
  /^#\s*(?:include|define)\b/,
  /^(?:\/\/|\/\*|\*\/)/,
  /^[{}]+[;,]?$/,
  /^<(?:!DOCTYPE|!--|\/?[a-z][a-z0-9]*)(?:\s[^>]*)?\/?>/i,
  /<\/[a-z][a-z0-9]*>$/i,
  /[=()\]"'\w]\s*;$|[)\w]\s*\{$/,
  /^(?:if|while|for|switch)\s*\(/,
  /^(?:(?:if|elif|while|for|def|class|with|except)\b.*|else|try|finally|default|case\s.+):$/,
  /^(?:print|printf|scanf|input|puts|gets|cout|cin|return)\s*(?:\(|<<|>>)/,
  /^(?:from\s+\w[\w.]*\s+)?import\s+[\w.*, ]+$/,
  /^(?:SELECT|INSERT INTO|UPDATE|CREATE (?:TABLE|DATABASE|INDEX)|DELETE FROM|ALTER TABLE|DROP TABLE|FROM|WHERE|VALUES|ORDER BY|GROUP BY)\s/,
  /^[a-z_]\w*\s*(?:[-+*/%]?=)\s*(?:input|int|float|str|range|len|list)\(/,
];
/** Is this line of a page program code? */
export function codeLine(line: string): boolean {
  const t = line.trim();
  return t.length > 0 && !/^[\u0980-\u09FF]/.test(t) && CODE.some((re) => re.test(t));
}

export const codeInside = (text: string): boolean => text.split("\n").filter(codeLine).length >= 2;

/** A line, where it starts and ends across the page, and whether its letters all have one width. */
export type PlacedLine = { text: string; x: number; end: number; mono?: boolean };

/** The lines, those of code with the spaces they start with. */
export function indentCode(lines: PlacedLine[]): string[] {
  const out = lines.map((l) => l.text);
  const isCode = lines.map((l) => l.mono || codeLine(l.text));
  for (let i = 0; i < lines.length; i++) {
    if (!isCode[i]) continue;
    let j = i;
    // A line that doesn't look like code ("a = b + c") between two that do belongs to them.
    while (j + 1 < lines.length && (isCode[j + 1] || (isCode[j + 2] && !/[\u0980-\u09FF]/.test(lines[j + 1].text)))) j++;
    const run = lines.slice(i, j + 1).filter((l) => l.text.trim());
    if (run.length > 1) {
      const widths = run.map((l) => (l.end - l.x) / l.text.trim().length).sort((a, b) => a - b);
      const one = widths[widths.length >> 1];
      const left = Math.min(...run.map((l) => l.x));
      if (one > 0) for (let k = i; k <= j; k++) out[k] = " ".repeat(Math.min(32, Math.max(0, Math.round((lines[k].x - left) / one)))) + lines[k].text.trimStart();
    }
    i = j;
  }
  return out;
}

/** Runs of spaces to one, but not the ones a line of code starts with. */
export const tidySpaces = (text: string): string => text.replace(/(\S)[ \t]{2,}(?=\S)/g, "$1 ").replace(/[ \t]+$/gm, "");
