/* "Tidy code": sets lines in by their blocks. Only spaces at the two ends of lines change (and the case of SQL's own words), never what the code does. */

const TAB = "    ";

/** The same text with strings and comments blanked, so that braces inside them don't count. `inBlock`: a comment from the line before goes on. */
function bare(line: string, inBlock: boolean): { text: string; inBlock: boolean } {
  let out = "";
  let quote = "";
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inBlock) {
      if (c === "*" && line[i + 1] === "/") {
        inBlock = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
      continue;
    }
    if (c === "/" && line[i + 1] === "/") break;
    if (c === "/" && line[i + 1] === "*") {
      inBlock = true;
      i++;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      quote = c;
      out += '"';
      continue;
    }
    out += c;
  }
  return { text: out.trim(), inBlock };
}

/** C, JavaScript and CSS: by braces. */
export function tidyBraces(code: string, lang: "c" | "javascript" | "css"): string {
  const out: string[] = [];
  /** How far in the lines of each open block stand; `label`: a case is open in it. */
  const blocks: { at: number; label: boolean }[] = [{ at: 0, label: false }];
  let round = 0;
  let hang = 0;
  let inBlock = false;
  let template = false;
  for (const raw of code.replace(/\r\n?/g, "\n").split("\n")) {
    const was = inBlock;
    const line = raw.trim();
    const b = bare(line, inBlock);
    inBlock = b.inBlock;
    // The inside of a long comment or of a `…` text of several lines stays as it is.
    if (template || was) {
      out.push(raw.trimEnd());
      if ((raw.match(/`/g) ?? []).length % 2) template = !template;
      continue;
    }
    if (lang === "javascript" && (line.match(/`/g) ?? []).length % 2) template = true;
    if (!line) {
      out.push("");
      continue;
    }
    if (lang === "c" && line.startsWith("#")) {
      out.push(line);
      continue;
    }
    const t = b.text;
    const label = lang !== "css" && /^(case\b.*|default\s*):/.test(t);
    const closers = t.match(/^[})\];,\s]*/)![0].replace(/[^}]/g, "").length;
    for (let i = 0; i < closers && blocks.length > 1; i++) blocks.pop();
    if (closers) hang = 0;
    const top = blocks[blocks.length - 1];
    // After leading closers the line stands where its block began.
    let at = closers ? blocksBack(blocks) : top.at + (top.label && !label ? 1 : 0) + (round > 0 && !/^[)\]]/.test(t) ? 1 : 0);
    if (!closers) at += t.startsWith("{") ? Math.max(0, hang - 1) : hang;
    out.push(TAB.repeat(at) + line);
    if (label) top.label = true;
    const rest = closers ? t.replace(/^[})\];,\s]*/, (m) => m.replace(/}/g, "")) : t;
    for (const c of rest) {
      if (c === "{") blocks.push({ at: at + 1, label: false });
      else if (c === "}") {
        if (blocks.length > 1) blocks.pop();
      } else if (c === "(" || c === "[") round++;
      else if (c === ")" || c === "]") round = Math.max(0, round - 1);
    }
    if (!t || lang === "css") continue;
    const head = round === 0 && (/^(}\s*)?(else\s+)?(if|for|while)\b.*\)$/.test(t) || /^(}\s*)?else$|^do$/.test(t));
    hang = head ? (t.startsWith("}") ? 1 : hang + 1) : /[{;}]$/.test(t) ? 0 : hang;
  }
  return close(out);
}
/** Where a line that closes a block stands: as far in as the block around it, one more inside an open case. */
const blocksBack = (blocks: { at: number; label: boolean }[]) => blocks[blocks.length - 1].at + (blocks[blocks.length - 1].label ? 1 : 0);

const VOID = new Set("area base br col embed hr img input link meta param source track wbr !doctype".split(" "));
/** Tags whose end is often left out: the next one of their kind, or the end of what they stand in, closes them. */
const LOOSE: Record<string, string[]> = { p: ["p"], li: ["li"], dt: ["dt", "dd"], dd: ["dt", "dd"], option: ["option"], tr: ["tr", "td", "th"], td: ["td", "th"], th: ["td", "th"] };

export function tidyHtml(code: string): string {
  const out: string[] = [];
  const src = code.replace(/\r\n?/g, "\n").split("\n");
  /** The tags that are open now. */
  const open: string[] = [];
  const shut = (tag: string) => {
    const k = open.lastIndexOf(tag);
    if (k >= 0) open.length = k;
  };
  const start = (tag: string) => {
    while (LOOSE[tag]?.includes(open[open.length - 1])) open.pop();
    if (!VOID.has(tag)) open.push(tag);
  };
  for (let i = 0; i < src.length; i++) {
    const line = src[i].trim();
    if (!line) {
      out.push("");
      continue;
    }
    const inner = line.match(/^<(script|style|pre|textarea)\b[^>]*>$/i);
    if (inner) {
      const tag = inner[1].toLowerCase();
      let j = i + 1;
      while (j < src.length && !new RegExp(`</${tag}\\s*>`, "i").test(src[j])) j++;
      if (j < src.length) {
        const pad = TAB.repeat(open.length);
        const asIs = tag === "pre" || tag === "textarea";
        const body = src.slice(i + 1, j);
        out.push(pad + line);
        if (asIs) out.push(...body, src[j].trimEnd());
        else out.push(...tidyBraces(body.join("\n"), tag === "script" ? "javascript" : "css").replace(/\n$/, "").split("\n").map((l) => (l ? pad + TAB + l : "")), pad + src[j].trim());
        i = j;
        continue;
      }
    }
    // What the line begins by closing stands with what it closes; the rest counts for the lines after it.
    let at = -1;
    let end = 0;
    for (const m of line.replace(/<!--.*?-->/g, (x) => " ".repeat(x.length)).matchAll(/<(\/?)([a-z!][a-z0-9]*)(?:"[^"]*"|'[^']*'|[^<>"'])*>/gi)) {
      const tag = m[2].toLowerCase();
      if (at < 0 && m[1] && !line.slice(end, m.index).trim()) {
        shut(tag);
        end = m.index + m[0].length;
        continue;
      }
      if (at < 0) {
        if (!m[1] && m.index === 0) while (LOOSE[tag]?.includes(open[open.length - 1])) open.pop();
        at = open.length;
      }
      if (m[1]) shut(tag);
      else if (!m[0].endsWith("/>")) start(tag);
    }
    out.push(TAB.repeat(at < 0 ? open.length : at) + line);
  }
  return close(out);
}

/** Python: its blocks are the spaces themselves, so they only become even: a tab is four, nothing is left at the ends of lines. */
export const tidyPython = (code: string) => close(code.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/^[\t ]+/, (m) => m.replace(/ {0,3}\t/g, TAB)).trimEnd()));

const SQL = new Set("select from where and or not insert into values update set delete create table drop alter add column order by group having as distinct primary key foreign references null is in like between join inner left right outer on union all limit asc desc integer text real numeric varchar char date count sum avg min max if exists unique check default index view begin commit".split(" "));
export const tidySql = (code: string) =>
  close(
    code
      .replace(/\r\n?/g, "\n")
      .split(/('(?:[^']|'')*'|"[^"]*"|--[^\n]*|\/\*[\s\S]*?\*\/)/)
      .map((part, i) => (i % 2 ? part : part.replace(/[A-Za-z_]\w*/g, (w) => (SQL.has(w.toLowerCase()) ? w.toUpperCase() : w))))
      .join("")
      .split("\n")
      .map((l) => l.trimEnd()),
  );

/** One empty line at most between lines, one line end at the end. */
const close = (lines: string[]) => `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() === "" ? "" : lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+|\s+$/g, "")}\n`;

export function tidy(code: string, lang: "c" | "python" | "html" | "css" | "javascript" | "sql"): string {
  if (!code.trim()) return code;
  return lang === "python" ? tidyPython(code) : lang === "html" ? tidyHtml(code) : lang === "sql" ? tidySql(code) : tidyBraces(code, lang);
}
