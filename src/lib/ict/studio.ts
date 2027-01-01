/* The code studio's rules for a project's files: what each language needs, hidden files, tests and tables from a CSV. No page, no browser. */
import type { CodeLang } from "./types";

export type ProjectKind = CodeLang | "js";
export const KINDS: ProjectKind[] = ["c", "web", "sql", "python", "js"];
export const isKind = (x: unknown): x is ProjectKind => KINDS.includes(x as ProjectKind);
export type PFile = { name: string; code: string };
export type EditLang = "c" | "python" | "html" | "css" | "javascript" | "sql";

/** How much a project may hold (the server checks the same). */
export const MAX_FILES = 12;
export const MAX_FILE = 64 * 1024;
export const MAX_ALL = 256 * 1024;

/** What a program reads and its tests, kept beside it in the project but not shown as files. */
export const INPUT = "input.txt";
export const TESTS = "tests.json";
export const hidden = (name: string) => name === INPUT || name === TESTS;

const EXT: Record<ProjectKind, string[]> = { c: ["c", "h"], python: ["py"], js: ["js"], sql: ["sql"], web: ["html", "css", "js"] };
export const extsOf = (k: ProjectKind) => EXT[k];
const extOf = (name: string) => name.match(/\.([a-z]+)$/i)?.[1].toLowerCase() ?? "";

export function langOf(kind: ProjectKind, name: string): EditLang {
  const e = extOf(name);
  if (kind === "web") return e === "css" ? "css" : e === "js" ? "javascript" : "html";
  return kind === "js" ? "javascript" : kind;
}

export const MAIN: Record<ProjectKind, string> = { c: "main.c", python: "main.py", js: "main.js", sql: "main.sql", web: "index.html" };

/** The file a run starts from: the first one that can be (a header or a style sheet cannot). */
export function mainFile(kind: ProjectKind, files: PFile[]): string {
  const shown = files.filter((f) => !hidden(f.name));
  const can = shown.filter((f) => (kind === "web" ? extOf(f.name) === "html" : extOf(f.name) !== "h"));
  if (kind === "web") return (can.find((f) => f.name === "index.html") ?? can[0] ?? shown[0])?.name ?? MAIN.web;
  return (can[0] ?? shown[0])?.name ?? MAIN[kind];
}

/** The program for a run: the main file first, the rest after it, hidden ones left out. */
export function programFiles(kind: ProjectKind, files: PFile[]): PFile[] {
  const main = mainFile(kind, files);
  const shown = files.filter((f) => !hidden(f.name));
  const first = shown.filter((f) => f.name === main);
  const rest = shown.filter((f) => f.name !== main);
  // JavaScript files run one after another, so what the main one uses comes before it.
  return kind === "js" ? [...rest, ...first] : [...first, ...rest];
}

/** SQL: the files above the open one prepare the tables for it. */
export function sqlBefore(files: PFile[], open: string): string {
  const shown = files.filter((f) => !hidden(f.name));
  const k = shown.findIndex((f) => f.name === open);
  return shown.slice(0, Math.max(0, k)).map((f) => f.code.trim().replace(/;?\s*$/, ";")).filter((s) => s !== ";").join("\n");
}

/** A name for a file, with the ending its language needs; null: not possible here. */
export function fileName(kind: ProjectKind, wanted: string, files: PFile[], self?: string): string | null {
  let n = wanted.trim().replace(/\s+/g, "-").slice(0, 50);
  if (!/^[\w.\-]+$/.test(n) || /^\./.test(n)) return null;
  if (!EXT[kind].includes(extOf(n))) n = `${n.replace(/\.+$/, "")}.${EXT[kind][0]}`;
  if (hidden(n) || files.some((f) => f.name !== self && f.name.toLowerCase() === n.toLowerCase())) return null;
  return n;
}
export function freeName(kind: ProjectKind, files: PFile[], base = kind === "web" ? "page" : "file", ext = EXT[kind][0]): string {
  for (let i = 2; ; i++) {
    const n = `${base}${i}.${ext}`;
    if (!files.some((f) => f.name === n)) return n;
  }
}

const size = (s: string) => new TextEncoder().encode(s).length;
/** Why these files can't be kept, or null. */
export function tooBig(files: PFile[]): "files" | "file" | "all" | null {
  if (files.length > MAX_FILES) return "files";
  if (files.some((f) => size(f.code) > MAX_FILE)) return "file";
  return files.reduce((n, f) => n + size(f.code), 0) > MAX_ALL ? "all" : null;
}

/* ---------- the learner's own tests ---------- */

export type CodeTest = { in: string; out: string };
export function readTests(files: PFile[]): CodeTest[] {
  try {
    const list = JSON.parse(files.find((f) => f.name === TESTS)?.code ?? "[]") as CodeTest[];
    return Array.isArray(list) ? list.filter((t) => typeof t?.in === "string" && typeof t?.out === "string").slice(0, 20) : [];
  } catch {
    return [];
  }
}
/** Files with one of the hidden ones put in, changed or (empty) taken out. */
export function withHidden(files: PFile[], name: typeof INPUT | typeof TESTS, code: string): PFile[] {
  const rest = files.filter((f) => f.name !== name);
  return code ? [...rest, { name, code }] : rest;
}
const plain = (s: string) => s.replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trim();
/** Spaces at the ends of lines and empty lines at the end don't count, as in the challenges. */
export const sameOut = (a: string, b: string) => plain(a) === plain(b);

/* ---------- a table from a CSV ---------- */

export function readCsv(text: string): string[][] {
  const s = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const first = s.split("\n")[0];
  const sep = [",", ";", "\t"].map((c) => [c, first.split(c).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') cell += s[++i];
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === sep) {
      rows[rows.length - 1].push(cell);
      cell = "";
    } else if (c === "\n") {
      rows[rows.length - 1].push(cell);
      cell = "";
      rows.push([]);
    } else cell += c;
  }
  rows[rows.length - 1].push(cell);
  return rows.filter((r) => r.some((x) => x.trim()));
}

const word = (s: string, i: number) => {
  const n = s.trim().replace(/[^\p{L}\p{M}\p{N}_]+/gu, "_").replace(/^_+|_+$/g, "");
  return !n ? `col${i + 1}` : /^\p{N}/u.test(n) ? `c_${n}` : n;
};
const quote = (s: string) => `"${s.replace(/"/g, '""')}"`;
/** Names SQLite takes bare stay bare; others stand in quotation marks. */
const ident = (s: string) => (/^[A-Za-z_]\w*$/.test(s) && !/^(order|group|table|select|from|where|index|values|key|to|by|as|in|on|or|and|not|set|add|all|is|if|like)$/i.test(s) ? s : quote(s));

/** CREATE TABLE and INSERT for a CSV whose first row holds the names of the columns; null: nothing in it. */
export function csvToSql(name: string, text: string, most = 2000): { sql: string; table: string; rows: number; left: number } | null {
  const [head, ...rows] = readCsv(text);
  if (!head || !rows.length) return null;
  const table = word(name.replace(/\.[^.]*$/, ""), 0);
  const seen = new Set<string>();
  const cols = head.map((h, i) => {
    let n = word(h, i);
    while (seen.has(n.toLowerCase())) n += "_2";
    seen.add(n.toLowerCase());
    return n;
  });
  const type = cols.map((_, i) => {
    const v = rows.map((r) => (r[i] ?? "").trim()).filter(Boolean);
    // 017… is a phone number or a code, not a number.
    if (!v.length || v.some((x) => /^-?0\d/.test(x))) return "TEXT";
    return v.every((x) => /^-?\d{1,15}$/.test(x)) ? "INTEGER" : v.every((x) => /^-?\d+(\.\d+)?$/.test(x)) ? "REAL" : "TEXT";
  });
  const take = rows.slice(0, most);
  const cell = (v: string | undefined, i: number) => (!v?.trim() ? "NULL" : type[i] === "TEXT" ? `'${v.trim().replace(/'/g, "''")}'` : v.trim());
  const lines = take.map((r) => `(${cols.map((_, i) => cell(r[i], i)).join(", ")})`);
  const parts: string[] = [];
  for (let i = 0; i < lines.length; i += 200) parts.push(`INSERT INTO ${ident(table)} VALUES\n${lines.slice(i, i + 200).join(",\n")};`);
  return { sql: `CREATE TABLE ${ident(table)} (\n${cols.map((c, i) => `    ${ident(c)} ${type[i]}`).join(",\n")}\n);\n${parts.join("\n")}\n`, table, rows: take.length, left: rows.length - take.length };
}

/* ---------- a new project ---------- */

export const STARTERS: Record<ProjectKind, PFile[]> = {
  c: [{ name: "main.c", code: '#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}\n' }],
  python: [{ name: "main.py", code: 'print("Hello, World!")\n' }],
  js: [{ name: "main.js", code: 'console.log("Hello, World!");\n' }],
  sql: [{ name: "main.sql", code: "CREATE TABLE student (\n    roll INTEGER PRIMARY KEY,\n    name TEXT,\n    marks INTEGER\n);\nINSERT INTO student VALUES (1, 'দিশা', 92), (2, 'রাফি', 85);\n\nSELECT * FROM student;\n" }],
  web: [
    { name: "index.html", code: '<!DOCTYPE html>\n<html>\n<head>\n    <title>আমার পেজ</title>\n    <link rel="stylesheet" href="style.css">\n</head>\n<body>\n    <h1>হ্যালো!</h1>\n    <p>এখানে লেখো, পাশে সঙ্গে সঙ্গে দেখো।</p>\n    <script src="script.js"></script>\n</body>\n</html>\n' },
    { name: "style.css", code: "body {\n    font-family: sans-serif;\n    padding: 16px;\n}\n" },
    { name: "script.js", code: 'console.log("পেজ তৈরি");\n' },
  ],
};
