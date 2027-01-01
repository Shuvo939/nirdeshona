/*
 * Things C accepts but a learner almost never means, and what Python's messages say. Pure: the editor shows
 * them beside the line, the tests run them over every program of the course.
 */
import { codeOnly } from "./cc/source";
import type { CodeError } from "./cc/errors";

/** "Look here" notes for a C program; they never stop it. */
export function hintsC(source: string): CodeError[] {
  const src = source.replace(/\r\n?/g, "\n");
  const code = codeOnly(src);
  const found: CodeError[] = [];
  const add = (at: number, len: number, text: string) => {
    const before = code.slice(0, at);
    const line = before.split("\n").length;
    if (!found.some((f) => f.line === line && f.text === text)) found.push({ line, col: at - before.lastIndexOf("\n"), len, text });
  };
  const kinds = new Map<string, string>();
  const arrays = new Set<string>();
  for (const m of code.matchAll(/\b(int|float|double|char|long long|long|short|unsigned int|unsigned)\s+([^;(){}]*)(?=[;)])/g))
    for (const part of split(m[2])) {
      const d = part.match(/^\s*(\**)\s*([A-Za-z_]\w*)\s*(\[)?/);
      if (!d) continue;
      if (d[1] || d[3]) arrays.add(d[2]);
      // The same name with two types (in two functions): say nothing about it.
      kinds.set(d[2], kinds.has(d[2]) && kinds.get(d[2]) !== m[1] ? "?" : m[1]);
    }
  for (const m of code.matchAll(/\b(scanf|printf)\s*\(/g)) {
    const open = m.index + m[0].length;
    const end = closing(code, open - 1);
    if (end < 0) continue;
    const args = pieces(src, code, open, end);
    const fmt = args[0]?.text.trim() ?? "";
    if (!/^"(?:\\.|[^"\\])*"$/.test(fmt)) continue;
    const marks = [...fmt.matchAll(/%(%|[-+ 0#]*(\*|\d+)?(?:\.(\*|\d+))?(hh|h|ll|l|L|z)?([a-zA-Z]|\[[^\]]*\]))/g)].filter((x) => x[1] !== "%");
    const stars = m[1] === "printf" ? marks.reduce((n, x) => n + (x[2] === "*" ? 1 : 0) + (x[3] === "*" ? 1 : 0), 0) : 0;
    const wants = m[1] === "scanf" ? marks.filter((x) => !/^%\*/.test(x[0])) : marks;
    const given = args.slice(1);
    if (given.length < wants.length + stars) add(m.index, m[1].length, `${m[1]}-এ % চিহ্ন ${bn(wants.length + stars)}টি, কিন্তু মান দেওয়া হয়েছে ${bn(given.length)}টি।`);
    else if (given.length > wants.length + stars) add(m.index, m[1].length, `${m[1]}-এ মান বেশি দেওয়া হয়েছে: % চিহ্ন ${bn(wants.length + stars)}টি, মান ${bn(given.length)}টি।`);
    if (stars) continue;
    given.slice(0, wants.length).forEach((g, i) => {
      const name = g.text.trim();
      const conv = wants[i][5];
      const size = wants[i][4] ?? "";
      if (m[1] === "scanf") {
        const plain = /^[A-Za-z_]\w*$/.test(name);
        if (plain && kinds.has(name) && !arrays.has(name)) return add(g.at, g.text.trim().length, `scanf-এ ${name}-এর আগে & লাগবে: &${name}`);
        const v = name.match(/^&\s*([A-Za-z_]\w*)$/)?.[1];
        const k = v && !arrays.has(v) ? kinds.get(v) : undefined;
        if (k === "double" && /[feg]/.test(conv) && size !== "l") add(g.at, name.length, `${v} double টাইপের, scanf-এ %lf লেখো।`);
        else if (k === "float" && (conv === "d" || size === "l")) add(g.at, name.length, `${v} float টাইপের, scanf-এ %f লেখো।`);
        else if (k === "int" && /[feg]/.test(conv)) add(g.at, name.length, `${v} int টাইপের, scanf-এ %d লেখো।`);
      } else if (/^[A-Za-z_]\w*$/.test(name) && !arrays.has(name)) {
        const k = kinds.get(name);
        if ((k === "float" || k === "double") && /[dicu]/.test(conv)) add(g.at, name.length, `${name} দশমিক সংখ্যা (${k}), printf-এ %f লেখো, না হলে ভুল মান দেখাবে।`);
        else if (k === "int" && /[feg]/.test(conv)) add(g.at, name.length, `${name} পূর্ণসংখ্যা (int), printf-এ %d লেখো, না হলে ভুল মান দেখাবে।`);
      }
    });
  }
  for (const m of code.matchAll(/\b(if|while|for)\s*\(/g)) {
    const open = m.index + m[0].length - 1;
    const end = closing(code, open);
    if (end < 0) continue;
    const inside = code.slice(open + 1, end);
    const cond = m[1] === "for" ? (inside.split(";")[1] ?? "") : inside;
    const from = m[1] === "for" ? open + 1 + inside.indexOf(";") + 1 : open + 1;
    const eq = cond.match(/^\s*[A-Za-z_]\w*(?:\[[^\]]*\])?\s*(=)(?!=)\s*[^=]/);
    if (eq) add(from + cond.indexOf("="), 1, `${m[1]}-এর শর্তে = মানে মান বসানো। তুলনা করতে == লেখো।`);
    const after = code.slice(end + 1).match(/^[ \t]*;/);
    if (!after) continue;
    if (m[1] === "while" && /\}\s*$/.test(code.slice(0, m.index))) continue; // do { } while (…);
    // A loop with its work in the head and nothing after it on purpose is rare and has no block following.
    if (/^[ \t]*;\s*(\{|\n[ \t]+\S)/.test(code.slice(end + 1)) || m[1] === "if") add(end + after[0].length, 1, `${m[1]} (...)-এর ঠিক পরে ; আছে, তাই নিচের কাজটি এর ভেতরে পড়ছে না।`);
  }
  return found.sort((a, b) => a.line - b.line).slice(0, 8);
}

const bn = (n: number) => n.toLocaleString("bn-BD");
function closing(code: string, open: number): number {
  let d = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === "(") d++;
    else if (code[i] === ")" && --d === 0) return i;
  }
  return -1;
}
function split(s: string): string[] {
  const out = [""];
  let d = 0;
  for (const ch of s) {
    if ("([{".includes(ch)) d++;
    if (")]}".includes(ch)) d--;
    if (ch === "," && !d) out.push("");
    else out[out.length - 1] += ch;
  }
  return out;
}
/** The arguments between `from` and `to`, each with where its text starts. */
function pieces(src: string, code: string, from: number, to: number): { text: string; at: number }[] {
  const out: { text: string; at: number }[] = [];
  let d = 0;
  let start = from;
  const put = (end: number) => {
    const raw = src.slice(start, end);
    if (raw.trim()) out.push({ text: raw, at: start + raw.length - raw.trimStart().length });
  };
  for (let i = from; i < to; i++) {
    if ("([{".includes(code[i])) d++;
    if (")]}".includes(code[i])) d--;
    if (code[i] === "," && !d) {
      put(i);
      start = i + 1;
    }
  }
  put(to);
  return out;
}

const PY: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^NameError: name '([^']+)' is not defined/, (m) => `'${m[1]}' নামে কিছু নেই। বানান দেখো, বা ব্যবহারের আগে মান দাও। লেখা হলে উদ্ধৃতি চিহ্নে রাখো: "${m[1]}"`],
  [/^IndentationError: expected an indented block/, () => "আগের লাইনের শেষে : আছে, তাই এই লাইনটি ভেতরে সরাতে হবে (Tab বা ৪টি স্পেস)।"],
  [/^IndentationError: unexpected indent/, () => "এই লাইনের শুরুতে বাড়তি ফাঁকা আছে।"],
  [/^(IndentationError|TabError)/, () => "লাইনের শুরুর ফাঁকা (indent) আগের লাইনের সঙ্গে মেলে না।"],
  [/^SyntaxError: expected ':'/, () => "লাইনের শেষে : বাদ পড়েছে।"],
  [/^SyntaxError: '(.)' was never closed/, (m) => `${m[1]} খোলা হয়েছে, বন্ধ করা হয়নি।`],
  [/^SyntaxError: unterminated string/, () => "উদ্ধৃতি চিহ্ন খোলা হয়েছে, বন্ধ করা হয়নি।"],
  [/^SyntaxError: Missing parentheses in call to 'print'/, () => "print-এর পরে বন্ধনী লাগবে: print(...)"],
  [/^SyntaxError: invalid syntax\. Maybe you meant '=='/, () => "তুলনা করতে == লেখো, একটি = মানে মান বসানো।"],
  [/^SyntaxError/, () => "ব্যাকরণে ভুল: এই লাইনে বা ঠিক আগের লাইনে চিহ্ন, বন্ধনী বা : দেখো।"],
  [/^ZeroDivisionError/, () => "শূন্য দিয়ে ভাগ করা হয়েছে।"],
  [/^ValueError: invalid literal for int\(\).*: (.+)$/, (m) => `int() ${m[1]} লেখাটিকে পূর্ণসংখ্যা বানাতে পারেনি। ইনপুটে শুধু সংখ্যা দাও।`],
  [/^ValueError: could not convert string to float: (.+)$/, (m) => `float() ${m[1]} লেখাটিকে সংখ্যা বানাতে পারেনি।`],
  [/^TypeError: can only concatenate str/, () => "লেখার সঙ্গে সংখ্যা + দিয়ে জোড়া যায় না। str(সংখ্যা) লেখো, বা কমা দিয়ে আলাদা করে print করো।"],
  [/^TypeError: unsupported operand type\(s\) for (.+?): '(\w+)' and '(\w+)'/, (m) => `${m[2]} আর ${m[3]} টাইপের মধ্যে ${m[1]} চলে না। input() সব সময় লেখা দেয়, সংখ্যার জন্য int(input()) লেখো।`],
  [/^TypeError: '(.+?)' not supported between instances of '(\w+)' and '(\w+)'/, (m) => `${m[2]} আর ${m[3]} টাইপ তুলনা করা যায় না। input()-এর মান int() দিয়ে সংখ্যা করো।`],
  [/^IndexError/, () => "তালিকায় এত নম্বর ঘর নেই। ঘর গোনা শুরু হয় ০ থেকে।"],
  [/^KeyError: (.+)$/, (m) => `dictionary-তে ${m[1]} নামে কিছু নেই।`],
  [/^AttributeError: '(\w+)' object has no attribute '(\w+)'/, (m) => `${m[1]} টাইপের মানে .${m[2]} নেই। বানান দেখো।`],
  [/^(ModuleNotFoundError|ImportError): No module named '([^']+)'/, (m) => `${m[2]} মডিউলটি এখানে নেই। Python-এর নিজের মডিউল (math, random …) চলে।`],
  [/^EOFError/, () => "input() আরও মান চাইছে, কিন্তু ইনপুট শেষ। ইনপুট ঘরে আরও লাইন দাও।"],
  [/^RecursionError/, () => "ফাংশন নিজেকে থামা ছাড়া ডেকেই চলেছে। থামার শর্ত দেখো।"],
  [/^UnboundLocalError.*'([^']+)'/, (m) => `ফাংশনের ভেতরে '${m[1]}' মান পাওয়ার আগেই ব্যবহার হয়েছে।`],
];

/** Python's own message with its line, and what it means. */
export function readPython(message: string, file = "main.py"): { text: string; errors: CodeError[] } {
  const last = message.trim().split("\n").at(-1) ?? "";
  const spots = [...message.matchAll(new RegExp(`File "${file.replace(/[.]/g, "\\.")}", line (\\d+)`, "g"))];
  const line = Number(spots.at(-1)?.[1] ?? 0);
  const rows = message.split("\n");
  const caret = rows.findIndex((r) => /^\s*[\^~]+\s*$/.test(r));
  const say = PY.map(([re, f]) => [last.match(re), f] as const).find(([m]) => m);
  const text = say ? say[1](say[0]!) : "";
  const full = `${line ? `লাইন ${line}: ` : ""}${text ? `${text}\n${last}` : last}`;
  return { text: full, errors: line ? [{ line, col: caret > 0 && /^SyntaxError/.test(last) ? Math.max(1, rows[caret].indexOf("^") - (rows[caret - 1].length - rows[caret - 1].trimStart().length) + 1) : 1, len: 0, text: text || last }] : [] };
}
