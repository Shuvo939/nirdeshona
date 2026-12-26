/*
 * The values in a program a learner may want to play with, found in the code itself so the playground can put a
 * slider, a box, a colour or a choice on each: `int n = 5`, `#define MAX 10`, `i <= 5`, `range(1, 11)`,
 * `border="1"`, `bgcolor="yellow"`, `padding: 16px`. Pure text work; tested in tune.test.ts.
 */
import type { CodeLang } from "./types";

export type Knob = {
  /** Same knob before and after its value changed. */
  id: string;
  name: string;
  line: number;
  /** Where the value sits in the code. */
  start: number;
  end: number;
  raw: string;
} & ({ kind: "number"; value: number; min: number; max: number; step: number } | { kind: "color"; value: string } | { kind: "choice"; value: string; options: string[] });

export const MAX_KNOBS = 12;

/** The code with strings and comments blanked (same length), so their numbers are left alone. */
function blank(code: string, lang: "c" | "python"): string {
  const re = lang === "c" ? /\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g : /#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
  return code.replace(re, (m) => m.replace(/[^\n]/g, " "));
}

const lineAt = (code: string, i: number) => code.slice(0, i).split("\n").length;

/** A slider range around a value: wide enough to try things, small enough not to run away. */
function range(raw: string): { min: number; max: number; step: number } {
  const v = Math.abs(Number(raw));
  const decimals = raw.split(".")[1]?.length ?? 0;
  const top = v <= 10 ? 20 : v <= 50 ? 100 : 10 ** Math.ceil(Math.log10(v * 2));
  return { min: -top, max: top, step: decimals ? 10 ** -Math.min(3, decimals) : 1 };
}

const NUM = String.raw`-?\d+(?:\.\d+)?`;

export function findKnobs(code: string, lang: CodeLang): Knob[] {
  const found: Omit<Extract<Knob, { kind: "number" }>, "id" | "line" | "kind" | "value">[] = [];
  const add = (name: string, start: number, raw: string, r = range(raw)) => {
    if (raw.length < 10 && !found.some((k) => k.start === start)) found.push({ name, start, end: start + raw.length, raw, ...r });
  };
  if (lang === "c" || lang === "python") {
    const s = blank(code, lang);
    const each = (re: RegExp, f: (m: RegExpExecArray) => void) => {
      for (let m = re.exec(s); m; m = re.exec(s)) f(m);
    };
    if (lang === "c") {
      each(new RegExp(String.raw`#define[ \t]+(\w+)[ \t]+(${NUM})(?![\w.])`, "g"), (m) => add(m[1], m.index + m[0].length - m[2].length, m[2]));
      // Every "name = number" of a declaration, also the second and third of `int a = 1, b = 2;`.
      each(/\b(?:int|float|double|long|short|unsigned)\b([^;(){}]*)[;)]/g, (d) => {
        const at = d.index + d[0].indexOf(d[1]);
        const re = new RegExp(String.raw`(?:^|,)\s*(\w+)\s*=\s*(${NUM})(?=\s*(?:,|$))`, "g");
        // The comma before the next name is the next match's start, so step back over it.
        for (let m = re.exec(d[1]); m; m = re.exec(d[1])) add(m[1], at + m.index + m[0].length - m[2].length, m[2]);
      });
      each(new RegExp(String.raw`\bfor\s*\(\s*(?:int\s+)?(\w+)\s*=\s*(${NUM})\s*;\s*\w+\s*(<=|>=|<|>|!=)\s*(${NUM})?`, "g"), (m) => {
        const a = m.index + m[0].indexOf("=") + 1;
        add(`${m[1]}-এর শুরু`, a + s.slice(a).search(/\S/), m[2]);
        if (m[4] !== undefined) add(`${m[1]} ${m[3]}`, m.index + m[0].length - m[4].length, m[4], { ...range(m[4]), min: -20 });
      });
      each(new RegExp(String.raw`\b(\w+)\s*(\+=|-=|\*=|/=)\s*(${NUM})(?![\w.])`, "g"), (m) => add(`${m[1]} ${m[2]}`, m.index + m[0].length - m[3].length, m[3]));
    } else {
      each(new RegExp(String.raw`^[ \t]*(\w+)[ \t]*=[ \t]*(${NUM})[ \t]*$`, "gm"), (m) => add(m[1], m.index + m[0].trimEnd().length - m[2].length, m[2]));
      each(/\brange\(([^()]*)\)/g, (m) => {
        const parts = m[1].split(",");
        let at = m.index + m[0].indexOf("(") + 1;
        parts.forEach((p, i) => {
          const v = p.trim();
          if (new RegExp(`^${NUM}$`).test(v)) add(parts.length === 1 ? "range শেষ" : ["range শুরু", "range শেষ", "range ধাপ"][i], at + p.indexOf(v), v);
          at += p.length + 1;
        });
      });
      each(new RegExp(String.raw`\b(\w+)\s*(\+=|-=|\*=|/=|//=)\s*(${NUM})(?![\w.])`, "g"), (m) => add(`${m[1]} ${m[2]}`, m.index + m[0].length - m[3].length, m[3]));
    }
  }
  return finish(
    code,
    found.map((k) => ({ ...k, kind: "number" as const, value: Number(k.raw) })),
  );
}

const COLOR_NAMES: Record<string, string> = { red: "#ff0000", green: "#008000", blue: "#0000ff", yellow: "#ffff00", black: "#000000", white: "#ffffff", gray: "#808080", grey: "#808080", orange: "#ffa500", purple: "#800080", pink: "#ffc0cb", brown: "#a52a2a", navy: "#000080", lime: "#00ff00", aqua: "#00ffff", cyan: "#00ffff", maroon: "#800000", olive: "#808000", teal: "#008080", silver: "#c0c0c0", gold: "#ffd700", lightgreen: "#90ee90", lightblue: "#add8e6", lightyellow: "#ffffe0" };
/** A colour a colour box can show (#rrggbb), or null. */
export function toHex(v: string): string | null {
  const x = v.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(x)) return x;
  if (/^#[0-9a-f]{3}$/.test(x)) return `#${[...x.slice(1)].map((c) => c + c).join("")}`;
  return COLOR_NAMES[x] ?? null;
}

const ATTR_MAX: Record<string, number> = { border: 20, cellpadding: 40, cellspacing: 40, colspan: 6, rowspan: 6, size: 30, width: 800, height: 600, hspace: 60, vspace: 60, start: 30, rows: 12, cols: 80, scrollamount: 40, maxlength: 40 };
const CHOICES: Record<string, string[]> = { align: ["left", "center", "right", "justify"], valign: ["top", "middle", "bottom"], target: ["_self", "_blank"], method: ["get", "post"], direction: ["left", "right", "up", "down"], behavior: ["scroll", "slide", "alternate"] };
const INPUTS = ["text", "password", "number", "email", "date", "checkbox", "radio", "file", "submit", "reset", "button"];

/** The same for a page: attribute values in HTML, sizes and colours in CSS. */
export function findPageKnobs(code: string, lang: "html" | "css"): Knob[] {
  type Draft = Knob extends infer K ? (K extends Knob ? Omit<K, "id" | "line"> : never) : never;
  const out: Draft[] = [];
  const s = code.replace(lang === "html" ? /<!--[\s\S]*?-->/g : /\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  if (lang === "html") {
    for (const t of s.matchAll(/<([a-z][a-z0-9]*)\b([^<>]*)>/gi)) {
      const tag = t[1].toLowerCase();
      const from = t.index + 1 + t[1].length;
      for (const a of t[2].matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) {
        const name = a[1].toLowerCase();
        const raw = a[2];
        const start = from + a.index + a[0].length - 1 - raw.length;
        const base = { name: `${tag} ${name}`, start, end: start + raw.length, raw };
        const num = /^(\d+)(%?)$/.exec(raw);
        const hex = /color/.test(name) ? toHex(raw) : null;
        if (hex) out.push({ ...base, kind: "color", value: hex });
        else if (num && name in ATTR_MAX) out.push({ ...base, end: start + num[1].length, raw: num[1], kind: "number", value: Number(num[1]), min: /span$/.test(name) ? 1 : 0, max: num[2] ? 100 : Math.max(ATTR_MAX[name], Number(num[1])), step: 1 });
        else if (CHOICES[name]) out.push({ ...base, kind: "choice", value: raw, options: CHOICES[name] });
        else if (name === "type" && tag === "input") out.push({ ...base, kind: "choice", value: raw, options: INPUTS });
        else if (name === "type" && tag === "ol") out.push({ ...base, kind: "choice", value: raw, options: ["1", "A", "a", "I", "i"] });
        else if (name === "type" && tag === "ul") out.push({ ...base, kind: "choice", value: raw, options: ["disc", "circle", "square"] });
      }
    }
  } else {
    for (const r of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = r[1].trim().split("\n").pop()!.trim().slice(0, 24);
      const from = r.index + r[1].length + 1;
      for (const d of r[2].matchAll(/([\w-]+)\s*:\s*([^;]+)/g)) {
        const at = from + d.index + d[0].length - d[2].length;
        const num = /^(\d+(?:\.\d+)?)(px|em|rem|%)$/.exec(d[2].trim());
        const hex = toHex(d[2]);
        const base = { name: `${sel} ${d[1]}`, start: at };
        if (hex) out.push({ ...base, end: at + d[2].trim().length, raw: d[2].trim(), kind: "color", value: hex });
        else if (num) out.push({ ...base, end: at + num[1].length, raw: num[1], kind: "number", value: Number(num[1]), min: 0, max: num[2] === "px" ? Math.max(100, Number(num[1]) * 2) : num[2] === "%" ? 100 : 6, step: num[2] === "px" || num[2] === "%" ? 1 : 0.1 });
      }
    }
  }
  return finish(code, out);
}

function finish(code: string, ks: (Knob extends infer K ? (K extends Knob ? Omit<K, "id" | "line"> : never) : never)[]): Knob[] {
  const seen = new Map<string, number>();
  return ks
    .sort((a, b) => a.start - b.start)
    .map((k) => {
      const n = (seen.get(k.name) ?? 0) + 1;
      seen.set(k.name, n);
      return { ...k, id: `${k.name}#${n}`, line: lineAt(code, k.start) } as Knob;
    })
    .slice(0, MAX_KNOBS);
}

/** The code with one knob set to a new value. */
export const turn = (code: string, k: Knob, value: string | number) => code.slice(0, k.start) + String(value) + code.slice(k.end);

/** Lines of `now` that differ from the same line of `before`. */
export function changedLines(before: string, now: string): boolean[] {
  const a = before.split("\n");
  return now.split("\n").map((l, i) => l !== a[i]);
}

/** Does the program read input? */
export const readsInput = (code: string, lang: "c" | "python") => (lang === "c" ? /\b(scanf|gets|fgets|getchar|getch)\s*\(/ : /\binput\s*\(/).test(blank(code, lang));

/* ---------- the query builder ---------- */

export type Query = { table: string; cols: string[]; where: { col: string; op: string; value: string; and?: "AND" | "OR" }[]; sort: string; desc: boolean; distinct: boolean };
export const OPS = ["=", "<>", ">", ">=", "<", "<=", "BETWEEN", "LIKE", "IS NULL"] as const;

const name = (s: string) => (/^[A-Za-z_]\w*$/.test(s) ? s : `"${s.replace(/"/g, '""')}"`);
/** A typed value as SQL: a number for a number column, otherwise quoted text. */
const lit = (v: string, numeric: boolean) => (numeric && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? v.trim() : `'${v.replace(/'/g, "''")}'`);

/** The SELECT statement for the choices made in the builder. */
export function buildQuery(q: Query, numeric: (col: string) => boolean): string {
  const cond = q.where
    .filter((w) => w.col && (w.op === "IS NULL" || w.value.trim()))
    .map((w, i) => {
      const n = numeric(w.col);
      const [a, b = a] = w.value.split(/\s*(?:,|-(?=\s)|থেকে)\s*/);
      const right = w.op === "IS NULL" ? "" : w.op === "BETWEEN" ? ` ${lit(a, n)} AND ${lit(b, n)}` : ` ${lit(w.value, n && w.op !== "LIKE")}`;
      return `${i ? `${w.and ?? "AND"} ` : ""}${name(w.col)} ${w.op}${right}`;
    });
  return [`SELECT ${q.distinct ? "DISTINCT " : ""}${q.cols.length ? q.cols.map(name).join(", ") : "*"}`, `FROM ${name(q.table)}`, ...(cond.length ? [`WHERE ${cond.join("\n  ")}`] : []), ...(q.sort ? [`ORDER BY ${name(q.sort)}${q.desc ? " DESC" : ""}`] : [])].join("\n") + ";";
}

/** Ten values to try one after another, around the one in the code. */
export function sweepValues(v: number, step = 1): number[] {
  if (Number.isInteger(v) && step >= 1 && Math.abs(v) <= 10) return Array.from({ length: 10 }, (_, i) => (v < 0 ? i - 10 : v === 0 ? i : i + 1));
  const round = (x: number) => (step >= 1 ? Math.round(x) : Number(x.toFixed(3)));
  return [...new Set(Array.from({ length: 10 }, (_, i) => round((v * (i + 1)) / 5)))];
}
