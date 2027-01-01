/*
 * Small changes made to a learner's C before the compiler sees it; every line keeps its number.
 * Old textbook forms (main() without a type) and going back with goto, which the compiler has no way to do.
 */

/** The same text with literals and comments blanked, so that searching finds only code. */
export const codeOnly = (src: string) => src.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

export function readyC(src: string): string {
  return goBack(implicitInt(src.replace(/\r\n?/g, "\n")));
}

/** `main()` with no type is int, as the old books write it. */
function implicitInt(src: string): string {
  const code = codeOnly(src);
  const m = code.match(/(^|[;}\n])([ \t]*)main\s*\(/);
  if (!m) return src;
  const at = m.index! + m[1].length + m[2].length;
  // A type on the line above ("void\nmain()") is one too.
  const before = code.slice(0, at).trimEnd();
  if (m[1] !== ";" && /[A-Za-z_]$/.test(before)) return src;
  return `${src.slice(0, at)}int ${src.slice(at)}`;
}

/**
 * `again: … goto again;` becomes a loop: `again: for(;;){{ … goto again__back; … } break; again__back:;}`, from the
 * label to the end of its block.
 */
function goBack(src: string): string {
  let s = src;
  for (let n = 0; n < 20; n++) {
    const code = codeOnly(s);
    let changed = false;
    for (const m of code.matchAll(/(^|[;{}:\n])([ \t]*)([A-Za-z_]\w*)[ \t]*:(?!:)/g)) {
      const name = m[3];
      if (name === "default" || name.endsWith("__back")) continue;
      const start = m.index + m[0].length;
      // "case X:" and "a ? b : c" are no labels.
      if (/\bcase\s*$/.test(code.slice(0, m.index + m[1].length + m[2].length)) || /^\s*for\(;;\)\{\{/.test(code.slice(start))) continue;
      let depth = 0;
      let end = start;
      for (; end < code.length; end++) {
        if (code[end] === "{") depth++;
        else if (code[end] === "}" && depth-- === 0) break;
      }
      const inside = s.slice(start, end);
      const again = new RegExp(`\\bgoto\\s+${name}\\b`, "g");
      if (!again.test(codeOnly(inside))) continue;
      const blank = codeOnly(inside);
      let body = "";
      let from = 0;
      for (const g of blank.matchAll(new RegExp(`\\bgoto\\s+${name}\\b`, "g"))) {
        body += inside.slice(from, g.index) + `goto ${name}__back`;
        from = g.index + g[0].length;
      }
      s = `${s.slice(0, start)} for(;;){{${body}${inside.slice(from)}} break; ${name}__back:;}${s.slice(end)}`;
      changed = true;
      break;
    }
    if (!changed) return s;
  }
  return s;
}
