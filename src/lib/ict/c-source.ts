/*
 * For stepping through C line by line, which the interpreter JSCPP does (programs are run by the real compiler, lib/ict/cc).
 * Works around the interpreter's limits without changing what the student
 * wrote: string literals are re-escaped so commas and spaces survive its preprocessor, letters
 * outside ASCII (Bangla) travel as private markers and are turned back on output, and length
 * modifiers (%ld, %lf, %lld, %hd) are dropped because every int is wide enough here.
 * Pure, shared by the worker build and the tests.
 */

/*
 * Markers (the interpreter's char holds one byte). Bangla (U+0980–U+09FF) takes two chars:
 * \x03 or \x04 then one printable ASCII char (0x21–0x7E, so never a space); anything else
 * outside ASCII takes \x01 hex \x02.
 */
const BN = 0x980;
function markerOf(cp: number): string {
  if (cp >= BN && cp < BN + 128) {
    const k = cp - BN;
    return String.fromCharCode(k < 94 ? 3 : 4) + String.fromCharCode(0x21 + (k % 94));
  }
  return `\x01${cp.toString(16)}\x02`;
}
const hex = (s: string) => [...s].map((c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");

export function encodeInput(input: string): string {
  return input.replace(/[^\x00-\x7f]/gu, (ch) => markerOf(ch.codePointAt(0)!));
}

export function decodeOutput(out: string): string {
  return out
    .replace(/([\x03\x04])([\x21-\x7e])/g, (_, p: string, c: string) => String.fromCodePoint(BN + (p === "\x03" ? 0 : 94) + c.charCodeAt(0) - 0x21))
    .replace(/\x01([0-9a-f]+)\x02/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)));
}

/** Runs `change` on the code only: literals and comments pass through untouched. */
function onCode(src: string, change: (code: string) => string): string {
  const parts: string[] = [];
  const code = src.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => `\x05${parts.push(m) - 1}\x06`);
  return change(code).replace(/\x05(\d+)\x06/g, (_, i: string) => parts[Number(i)]);
}
const codeOnly = (src: string) => src.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

const TYPE = "(?:(?:unsigned|signed|long|short|const)\\s+)*(?:int|float|double|char|long|short|unsigned)";

/**
 * Textbook C the interpreter does not read, turned into C it does (line numbers stay the same):
 * main() and void main(), (void), <conio.h> with getch()/clrscr(), #define constants and
 * prototypes without parameter names.
 */
export function modernC(src: string): string {
  const consts: [string, string][] = [];
  // #define NAME value: the value may be a string, so it is read before literals are set aside.
  const lines = src.split("\n").map((l) => {
    const m = l.match(/^\s*#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*(?:\/\/.*|\/\*.*\*\/\s*)?\r?$/);
    if (!m) return l;
    consts.push([m[1], m[2]]);
    return "";
  });
  return onCode(lines.join("\n"), (code) => {
    let c = code;
    for (const [name, value] of [...consts].reverse()) c = c.replace(new RegExp(`\\b${name}\\b`, "g"), () => value);
    c = c.replace(/^([ \t]*)#\s*include\s*<\s*conio\.h\s*>/gm, "$1").replace(/\b(?:getche?|clrscr)\s*\(\s*\)/g, "0");
    c = c.replace(/\(\s*void\s*\)/g, "()");
    c = c.replace(/^([ \t]*)(?:void\s+)?main\s*\(/gm, "$1int main(");
    // A prototype may leave parameter names out; the interpreter wants one for each.
    const bare = new RegExp(`^\\s*${TYPE}\\s*\\*?\\s*(\\[\\s*\\])?\\s*$`);
    c = c.replace(new RegExp(`^([ \\t]*(?:void|${TYPE})\\s*\\*?\\s*\\w+\\s*)\\(([^()]+)\\)(\\s*;)`, "gm"), (_, head: string, args: string, end: string) => {
      const named = args.split(",").map((a, i) => (bare.test(a) ? (a.includes("[") ? a.replace("[", ` nd_p${i}[`) : `${a} nd_p${i}`) : a));
      return `${head}(${named.join(",")})${end}`;
    });
    return c;
  });
}

/** A mistake or a feature the interpreter would pass over silently or explain badly; null when there is nothing to say. */
export function lintC(src: string): string | null {
  const code = codeOnly(src);
  const lineOf = (at: number) => code.slice(0, at).split("\n").length;
  for (const m of code.matchAll(/\bconst\s+(?:unsigned\s+|long\s+|short\s+)*(?:int|float|double|char|long|short)\s+(\w+)\s*=/g)) {
    const from = m.index + m[0].length;
    const hit = code.slice(from).match(new RegExp(`\\b${m[1]}\\s*(?:=(?!=)|[-+*/%]=|\\+\\+|--)|(?:\\+\\+|--)\\s*${m[1]}\\b`));
    if (hit) return `কম্পাইল এরর — লাইন ${lineOf(from + hit.index!)}: '${m[1]}' একটি ধ্রুবক (const), এর মান বদলানো যায় না।`;
  }
  const no: [RegExp, string][] = [
    [/\bgoto\b/, "goto"],
    [/\bstatic\b/, "static"],
    [/\bstruct\b/, "struct"],
    [/\bunion\b/, "union"],
    [/\bfopen\b/, "ফাইলের কাজ (fopen)"],
    [/\b[mc]alloc\b/, "malloc"],
  ];
  for (const [re, name] of no) {
    const at = code.search(re);
    if (at >= 0) return `লাইন ${lineOf(at)}: ${name} থাকলে ধাপে ধাপে দেখানো যায় না। প্রোগ্রামটি “চালাও” দিয়ে ঠিকই চলবে।`;
  }
  return null;
}

/** Rewrites string and char literals; code outside literals only as modernC() needs. */
export function encodeSource(source: string): string {
  const src = modernC(source);
  let out = "";
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    // Comments: keep, but drop non-ASCII inside them (they don't run anyway).
    if (c === "/" && src[i + 1] === "/") {
      const end = src.indexOf("\n", i);
      const stop = end < 0 ? src.length : end;
      out += src.slice(i, stop).replace(/[^\x00-\x7f]/gu, "?");
      i = stop;
      continue;
    }
    if (c === "/" && src[i + 1] === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end < 0 ? src.length : end + 2;
      out += src.slice(i, stop).replace(/[^\x00-\x7f]/gu, "?");
      i = stop;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let body = "";
      while (j < src.length && src[j] !== '"' && src[j] !== "\n") {
        if (src[j] === "\\" && j + 1 < src.length) {
          body += src[j] + src[j + 1];
          j += 2;
          continue;
        }
        const cp = src.codePointAt(j)!;
        const ch = String.fromCodePoint(cp);
        body += cp > 127 ? hex(markerOf(cp)) : ch === "," ? "\\x2c" : ch === " " ? "\\x20" : ch;
        j += ch.length;
      }
      body = body.replace(/%(-?\d*(?:\.\d+)?)(?:ll|l|h|hh|L)(?=[diouxXfeEgGc])/g, "%$1");
      out += `"${body}"`;
      i = j + 1;
      continue;
    }
    if (c === "'") {
      const end = src.indexOf("'", i + 1);
      if (end > i) {
        const inner = src.slice(i + 1, end);
        out += [...inner].length === 1 && inner.codePointAt(0)! > 127 ? "'?'" : `'${inner === "," ? "\\x2c" : inner === " " ? "\\x20" : inner}'`;
        i = end + 1;
        continue;
      }
    }
    // Non-ASCII outside literals (a Bangla identifier) is an error the student should see as written.
    out += c;
    i++;
  }
  return out;
}

/** Error text from the interpreter, in the student's terms (line numbers kept). */
export function friendlyError(msg: string): string {
  const m = decodeOutput(String(msg));
  const at = m.match(/^(\d+):(\d+)\s+/);
  const where = at ? `লাইন ${at[1]}: ` : "";
  if (/Parsing Failure/i.test(m)) {
    const line = m.match(/line (\d+) \(column (\d+)\)/);
    const found = m.match(/but (".*?"|end of input) found/)?.[1];
    return `সিনট্যাক্স এরর${line ? ` — লাইন ${line[1]}, কলাম ${line[2]}` : ""}: ব্যাকরণে ভুল আছে।${found ? ` এখানে ${found === "end of input" ? "প্রোগ্রাম হঠাৎ শেষ হয়ে গেছে" : `${found} পাওয়া গেল`} — আগের লাইনে ; বা বন্ধনী বাদ পড়েছে কি না দেখো।` : ""}`;
  }
  if (/overflow of (-?Infinity|NaN)/i.test(m)) return `রানটাইম এরর — ${where}শূন্য দিয়ে ভাগ করা হয়েছে।`;
  if (/overflow of/i.test(m)) return `রানটাইম এরর — ${where}মান টাইপের সীমার বাইরে চলে গেছে (overflow)।`;
  const missing = m.match(/variable (\w+) does not exist/);
  if (missing) return missing[1] === "printf" || missing[1] === "scanf" ? `${where}${missing[1]} চিনতে পারছি না — প্রথম লাইনে #include <stdio.h> লিখেছ তো?` : `${where}'${missing[1]}' ঘোষণা করা হয়নি — ব্যবহারের আগে টাইপসহ ঘোষণা করো (যেমন int ${missing[1]};)।`;
  if (/is not defined|not declared|undefined/i.test(m)) return `${where}ঘোষণা করা হয়নি এমন নাম ব্যবহার হয়েছে।\n${m}`;
  if (/uninitialized value/i.test(m)) return `${where}মান না বসানো (uninitialized) ভেরিয়েবল ব্যবহার হয়েছে।`;
  if (/insufficient arguments|insufficient for/i.test(m)) return `${where}printf-এ যতগুলো % আছে, ততগুলো মান দেওয়া হয়নি।`;
  if (/scanf/i.test(m)) return `${where}${m.replace(/^\d+:\d+\s+/, "")}`;
  if (/index out of bound|out of bound/i.test(m)) return `রানটাইম এরর — ${where}অ্যারের সীমার বাইরের ঘর ব্যবহার করা হয়েছে।`;
  return m;
}
