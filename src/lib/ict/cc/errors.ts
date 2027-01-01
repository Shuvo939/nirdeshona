/* What the C compiler and a stopped program say, in plain Bangla with the line it is about. */

export type CodeError = { line: number; col: number; len: number; text: string; /** Which of the project's files; the main one when not said. */ file?: string };

const WORDS: [RegExp, string | ((m: RegExpMatchArray, near: string) => string)][] = [
  [/^`([^']+)' expected$/, (m, near) => `${m[1]} বাদ পড়েছে${near ? `, "${near}"-এর আগে` : ""}।`],
  [/^`([^']+)' undeclared$/, (m) => undeclared(m[1])],
  [/^`([^']+)' already defined$/, (m) => `'${m[1]}' নামটি আগেই একবার ঘোষণা করা হয়েছে।`],
  [/^`([^']+)' function already defined$/, (m) => `'${m[1]}' ফাংশনটি দুইবার লেখা হয়েছে।`],
  [/^label `([^']+)' already defined$/, (m) => `'${m[1]}' লেবেলটি দুইবার আছে।`],
  [/^`([^']+)' not found$/, (m) => `'${m[1]}' লেবেলটি কোথাও নেই। goto যেখানে যেতে বলছে, সেখানে '${m[1]}:' লেখো।`],
  [/^function `([^']+)' expect (\d+) arguments, but (\d+)$/, (m) => `${m[1]}() ফাংশনে ${m[2]}টি মান দেওয়ার কথা, দেওয়া হয়েছে ${m[3]}টি।`],
  [/^cannot modify `const'$/, "এটি ধ্রুবক (const), এর মান বদলানো যায় না।"],
  [/^unexpected token$/, (_m, near) => (near ? `"${near}" এখানে বসার কথা নয়। আগের অংশের বন্ধনী বা ; দেখো।` : "এখানে এমন কিছু আছে যা বসার কথা নয়।")],
  [/^(ident|variable) expected$/, "এখানে একটি নাম (চলক বা ফাংশন) থাকার কথা।"],
  [/^type expected$/, "এখানে ডেটা টাইপ (int, float, char …) থাকার কথা।"],
  [/^statement expected$/, "এখানে একটি কাজ (statement) থাকার কথা।"],
  [/^expression expected$/, "এখানে একটি রাশি (expression) থাকার কথা।"],
  [/^string literal expected$/, "এখানে \"…\" চিহ্নের ভেতরে লেখা থাকার কথা।"],
  [/^String not closed$|^not closed$/, "\" চিহ্ন দিয়ে লেখা শুরু হয়েছে, শেষ হয়নি।"],
  [/^[Bb]lock comment not closed/, "/* দিয়ে শুরু করা মন্তব্য */ দিয়ে শেষ হয়নি।"],
  [/^Illegal (literal|byte sequence)$/, "এই চিহ্নটি C বোঝে না। বাংলা অক্ষর বা বাঁকা উদ্ধৃতিচিহ্ন (“ ”) কোডে বসেছে কি না দেখো।"],
  [/^(constant (integer|expression) expected|must be constant|initializer must be constant|allowed global reference only|Illegal initializer.*)$/, "এখানে স্থির মান লাগবে, চলক চলবে না।"],
  [/^(cannot assign to .*|lhs .*)$/, "= এর বাঁ পাশে এমন কিছু আছে যাতে মান রাখা যায় না।"],
  [/^cannot assign to incompatible struct$|^incompatible type$|^different type.*|^illegal type combination$/, "দুই পাশের ডেটা টাইপ মেলে না।"],
  [/^convert value from type `([^']+)' to(?: type)? `([^']+)'.*$/, (m) => `${m[1]} টাইপের মান ${m[2]} টাইপে বসানো হচ্ছে, টাইপ মেলে না।`],
  [/^cannot apply `([^']+)'.*$/, (m) => `${m[1]} অপারেটরটি এই টাইপের ওপর চলে না।`],
  [/^cannot use `([^']+)' except integers\.?$/, (m) => `${m[1]} শুধু পূর্ণসংখ্যার (int) ওপর চলে।`],
  [/^(cannot dereference raw type|array or pointer required for `\[')$/, "এটি অ্যারে বা পয়েন্টার নয়, তাই [ ] বা * দিয়ে মান নেওয়া যায় না।"],
  [/^int required for `\['$/, "অ্যারের ঘরের নম্বর পূর্ণসংখ্যা (int) হতে হবে।"],
  [/^array size must be greater than 0.*$/, "অ্যারের আকার ০-এর চেয়ে বড় হতে হবে।"],
  [/^(excess elements in array initializer|initializer more than array size|array size shorter than initializer)$/, "অ্যারের ঘরের চেয়ে বেশি মান দেওয়া হয়েছে।"],
  [/^buffer is shorter than string.*$/, "লেখাটি অ্যারের চেয়ে লম্বা। শেষের '\\0' সহ যত ঘর লাগে তত দাও।"],
  [/^incomplete struct: `([^']+)'$/, (m) => `struct ${m[1]} কোথাও ঘোষণা করা হয়নি।`],
  [/^wrong tag for `([^']+)'$/, (m) => `'${m[1]}' অন্য ধরনের নাম হিসেবে আগে এসেছে।`],
  [/^void function `return' a value$/, "void ফাংশন কোনো মান ফেরত দেয় না, শুধু return; লেখো।"],
  [/^`return' required a value$|^.*return.*value.*$/, "এই ফাংশনের একটি মান ফেরত দেওয়ার কথা।"],
  [/^`void' not allowed$/, "void টাইপের চলক হয় না।"],
  [/^case value `?([^']*)'? .*$|^duplicated$/, "একই case দুইবার আছে।"],
  [/^multiple default values$/, "একটি switch-এ একটির বেশি default থাকে না।"],
  [/^`?(break|continue)'? .*$/, (m) => `${m[1]} শুধু লুপ (বা switch)-এর ভেতরে বসে।`],
  [/^divide by 0$/, "শূন্য দিয়ে ভাগ করা হয়েছে।"],
  [/^only escape goto supported$/, "এই goto লুপের বা শর্তের ভেতরে ঢুকতে চায়, এখানে তা চলে না।"],
  [/^unknown directive: \[(.+)\]$/, (m) => `#${m[1]} নামে কোনো নির্দেশ নেই। #include বা #define-এর বানান দেখো।`],
  [/^Cannot open file: <?([^>]+)>?$/, (m) => `${m[1]} নামে কোনো হেডার ফাইল পাওয়া যায়নি। বানান দেখো, যেমন stdio.h।`],
  [/^main function must take.*$/, "main() কোনো মান নেয় না, int main() লেখো।"],
];

const HEADERS: Record<string, string[]> = {
  "stdio.h": ["printf", "scanf", "puts", "gets", "getchar", "putchar", "fgets", "fopen", "fclose", "fprintf", "fscanf", "sprintf", "sscanf"],
  "string.h": ["strlen", "strcpy", "strcat", "strcmp", "strrev", "strupr", "strlwr", "strstr", "strchr", "strncpy", "strncmp", "memset"],
  "math.h": ["sqrt", "pow", "sin", "cos", "tan", "log", "log10", "exp", "fabs", "ceil", "floor", "fmod", "round"],
  "stdlib.h": ["malloc", "calloc", "realloc", "free", "rand", "srand", "abs", "atoi", "atof", "exit", "qsort", "system"],
  "ctype.h": ["toupper", "tolower", "isdigit", "isalpha", "isupper", "islower", "isspace", "isalnum"],
  "conio.h": ["getch", "getche", "clrscr"],
  "time.h": ["time", "clock"],
};
function undeclared(name: string): string {
  const head = Object.keys(HEADERS).find((h) => HEADERS[h].includes(name));
  if (head) return `${name}() চিনতে পারছি না। শুরুতে #include <${head}> লেখো।`;
  const near = Object.values(HEADERS).flat().concat("main", "return", "int", "float", "while", "for", "if", "else").find((w) => close(w, name));
  return `'${name}' ঘোষণা করা হয়নি। ${near ? `'${near}' লিখতে চেয়েছিলে? বানান দেখো।` : `ব্যবহারের আগে টাইপসহ ঘোষণা করো (যেমন int ${name};) বা বানান মেলাও।`}`;
}
/** One letter missing, extra, changed or swapped, or only the case differs. */
function close(a: string, b: string): boolean {
  if (a === b) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** The compiler's text, read: where each mistake is and what it is. `source` is the file as the compiler had it. */
export function readErrors(log: string, source: string): { errors: CodeError[]; text: string } {
  const lines = source.split("\n");
  const rows = log.split("\n");
  const errors: CodeError[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < rows.length; i++) {
    const m = rows[i].match(/^(?:\/home\/)?([\w.\- ]+)\((\d+)\):\s*(.*)$/);
    if (!m || /^warning/.test(m[3])) continue;
    let line = Number(m[2]);
    const mark = rows.slice(i + 1, i + 4).find((r) => /^\s*\^~*\s*$/.test(r)) ?? "";
    let col = mark ? mark.indexOf("^") + 1 : 1;
    let len = mark ? mark.trim().length : 1;
    const near = (lines[line - 1] ?? "").slice(col - 1, col - 1 + len);
    // Of several complaints about one line only the first helps.
    if (seen.has(line)) continue;
    seen.add(line);
    let text = say(m[3].trim(), near);
    // "; expected" at the start of a line is about the end of the line before it.
    if (/^`[;,)}\]]' expected$/.test(m[3].trim()) && !(lines[line - 1] ?? "").slice(0, col - 1).trim()) {
      let k = line - 1;
      while (k > 0 && !codeLine(lines[k - 1])) k--;
      if (k > 0) {
        line = k;
        const kept = lines[k - 1].replace(/\/\/.*$/, "").trimEnd();
        col = kept.length || 1;
        len = 1;
        text = `শেষে ${m[3].trim()[1]} বাদ পড়েছে।`;
      }
    }
    errors.push({ line, col, len, text });
  }
  if (!errors.length) {
    const un = log.match(/Unresolved: (?:env\.)?([A-Za-z_]\w*)/);
    if (un) return { errors, text: un[1] === "main" || /main/.test(un[1]) ? "main() ফাংশন নেই। প্রোগ্রাম main() থেকে চলা শুরু করে।" : `${un[1]}() ফাংশনটি ডাকা হয়েছে, কিন্তু তার কাজ কোথাও লেখা নেই।` };
    const open = log.match(/Cannot open file: <?([^>\n]+)>?/);
    if (open) return { errors, text: say(`Cannot open file: ${open[1].trim()}`, "") };
    return { errors, text: log.replace(/\/home\//g, "").trim() || "কম্পাইল হয়নি।" };
  }
  return { errors, text: errors.slice(0, 5).map((e) => `লাইন ${e.line}: ${e.text}`).join("\n") };
}
const codeLine = (l: string) => !!l.replace(/\/\/.*$/, "").trim();
function say(msg: string, near: string): string {
  for (const [re, out] of WORDS) {
    const m = msg.match(re);
    if (m) return typeof out === "string" ? out : out(m, near);
  }
  return msg;
}

/** Why a running program stopped. */
export function stoppedWhy(msg: string): string {
  if (/divide by zero|division by zero/i.test(msg)) return "রানটাইম এরর: শূন্য দিয়ে ভাগ করা হয়েছে।";
  if (/out of bounds|index/i.test(msg)) return "রানটাইম এরর: অ্যারের সীমার বাইরে বা ভুল ঠিকানায় (pointer) যাওয়া হয়েছে।";
  if (/stack/i.test(msg)) return "রানটাইম এরর: ফাংশন নিজেকে থামা ছাড়া ডেকেই চলেছে (stack শেষ)। থামার শর্ত দেখো।";
  if (/unrepresentable|overflow/i.test(msg)) return "রানটাইম এরর: মানটি এই টাইপে ধরে না।";
  if (/memory/i.test(msg)) return "রানটাইম এরর: মেমরির সীমা শেষ।";
  return `রানটাইম এরর: প্রোগ্রাম হঠাৎ থেমে গেছে।${/unreachable/.test(msg) ? "" : ` (${msg})`}`;
}
