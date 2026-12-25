import type { Challenge } from "./types";

/*
 * Coding challenges. Tests run in the student's browser (the same runners as the lessons), so a
 * pass is practice, not an exam mark — the server stores only that it passed and the code.
 */
export const CHALLENGES: Challenge[] = [
  {
    key: "c-even-odd",
    chapter: 5,
    lang: "c",
    level: 1,
    title: "জোড় না বিজোড়",
    md: "একটি পূর্ণসংখ্যা n ইনপুট নাও। n জোড় হলে `Even`, বিজোড় হলে `Odd` ছাপাও।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    // এখানে লেখো\n    return 0;\n}\n',
    tests: [
      { input: "4", out: "Even" },
      { input: "7", out: "Odd" },
      { input: "0", out: "Even" },
      { input: "-3", out: "Odd" },
    ],
    hints: ["n % 2 দিয়ে ভাগশেষ দেখো।", "ঋণাত্মক বিজোড় সংখ্যার ক্ষেত্রে C-এ n % 2 এর মান −1 হয় — তাই == 0 দিয়ে জোড় যাচাই করাই নিরাপদ।"],
    explain: "n % 2 == 0 হলে জোড়, না হলে বিজোড়। ঋণাত্মক সংখ্যায় -3 % 2 = -1, তাই 'n % 2 == 1' লিখলে ভুল হয়।",
  },
  {
    key: "c-largest-three",
    chapter: 5,
    lang: "c",
    level: 1,
    title: "তিনটির মধ্যে বড়",
    md: "তিনটি পূর্ণসংখ্যা a, b, c ইনপুট নিয়ে সবচেয়ে বড়টি ছাপাও।",
    starter: '#include <stdio.h>\n\nint main() {\n    int a, b, c;\n    scanf("%d %d %d", &a, &b, &c);\n    \n    return 0;\n}\n',
    tests: [
      { input: "3 9 5", out: "9" },
      { input: "10 2 7", out: "10" },
      { input: "-1 -5 -2", out: "-1" },
      { input: "4 4 4", out: "4" },
    ],
    hints: ["প্রথমে max = a ধরো।", "তারপর b আর c-এর সঙ্গে তুলনা করে বড় হলে max বদলাও।"],
    explain: "max = a; if (b > max) max = b; if (c > max) max = c; — এভাবে সমান মান বা ঋণাত্মক সংখ্যাতেও ঠিক কাজ করে।",
  },
  {
    key: "c-sum-series",
    chapter: 5,
    lang: "c",
    level: 1,
    title: "১ থেকে n পর্যন্ত যোগফল",
    md: "n ইনপুট নিয়ে 1 + 2 + … + n এর যোগফল ছাপাও।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n, sum = 0;\n    scanf("%d", &n);\n    \n    printf("%d\\n", sum);\n    return 0;\n}\n',
    tests: [
      { input: "5", out: "15" },
      { input: "1", out: "1" },
      { input: "100", out: "5050" },
    ],
    hints: ["for (i = 1; i <= n; i++) লুপে sum-এ i যোগ করো।"],
    explain: "লুপ ছাড়াও সূত্রে করা যায়: n(n+1)/2।",
  },
  {
    key: "c-factorial",
    chapter: 5,
    lang: "c",
    level: 2,
    title: "ফ্যাক্টোরিয়াল",
    md: "n (0 ≤ n ≤ 12) ইনপুট নিয়ে n! ছাপাও। মনে রেখো 0! = 1।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
    tests: [
      { input: "5", out: "120" },
      { input: "0", out: "1" },
      { input: "10", out: "3628800" },
    ],
    hints: ["fact = 1 দিয়ে শুরু করো।", "i = 1 থেকে n পর্যন্ত fact = fact * i।"],
    explain: "fact = 1 দিয়ে শুরু করলে n = 0 হলে লুপ একবারও চলে না আর উত্তর 1 থাকে — 0! = 1।",
  },
  {
    key: "c-prime",
    chapter: 5,
    lang: "c",
    level: 2,
    title: "মৌলিক সংখ্যা",
    md: "n ইনপুট নাও। n মৌলিক হলে `Prime`, না হলে `Not prime` ছাপাও।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n;\n    scanf("%d", &n);\n    \n    return 0;\n}\n',
    tests: [
      { input: "2", out: "Prime" },
      { input: "15", out: "Not prime" },
      { input: "29", out: "Prime" },
      { input: "1", out: "Not prime" },
    ],
    hints: ["1 মৌলিক নয়।", "2 থেকে √n পর্যন্ত কোনো সংখ্যা দিয়ে বিভাজ্য হলে মৌলিক নয় (i * i <= n)।"],
    explain: "√n পর্যন্ত দেখলেই যথেষ্ট: n = a × b হলে a বা b-এর একটি অবশ্যই √n-এর সমান বা ছোট।",
  },
  {
    key: "c-reverse-number",
    chapter: 5,
    lang: "c",
    level: 2,
    title: "সংখ্যা উল্টানো",
    md: "একটি ধনাত্মক পূর্ণসংখ্যা n ইনপুট নিয়ে অঙ্কগুলো উল্টো ক্রমে ছাপাও (যেমন 1234 → 4321)।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n, rev = 0;\n    scanf("%d", &n);\n    \n    printf("%d\\n", rev);\n    return 0;\n}\n',
    tests: [
      { input: "1234", out: "4321" },
      { input: "7", out: "7" },
      { input: "120", out: "21" },
    ],
    hints: ["n % 10 শেষ অঙ্ক দেয়।", "rev = rev * 10 + n % 10; তারপর n = n / 10।"],
    explain: "প্রতি ধাপে শেষ অঙ্ক কেটে rev-এর ডানে বসাই; n শূন্য হলে থামি।",
  },
  {
    key: "c-array-average",
    chapter: 5,
    lang: "c",
    level: 3,
    title: "গড়ের চেয়ে বড় কয়টি",
    md: "প্রথমে n, তারপর n টি পূর্ণসংখ্যা ইনপুট নাও। গড়ের চেয়ে বড় সংখ্যা কয়টি তা ছাপাও।",
    starter: '#include <stdio.h>\n\nint main() {\n    int n, i, a[100];\n    scanf("%d", &n);\n    for (i = 0; i < n; i++) scanf("%d", &a[i]);\n    \n    return 0;\n}\n',
    tests: [
      { input: "5\n10 20 30 40 50", out: "2" },
      { input: "3\n5 5 5", out: "0" },
      { input: "4\n1 2 3 10", out: "1" },
    ],
    hints: ["প্রথম লুপে যোগফল বের করো, গড় = যোগফল / n (দশমিকে)।", "দ্বিতীয় লুপে গুনো কতগুলো গড়ের চেয়ে বড়।"],
    explain: "দুইবার অ্যারে পেরোতে হয়: আগে গড়, তারপর তুলনা। গড় দশমিকে রাখো (sum / (float)n), নইলে ভাগে দশমিক কেটে যায়।",
  },
  {
    key: "c-gcd",
    chapter: 5,
    lang: "c",
    level: 3,
    title: "গসাগু (GCD) ফাংশন",
    md: "দুটি ধনাত্মক পূর্ণসংখ্যার গসাগু বের করার একটি ফাংশন `int gcd(int a, int b)` লেখো, তারপর main থেকে ডেকে উত্তর ছাপাও।",
    starter: '#include <stdio.h>\n\nint gcd(int a, int b) {\n    \n}\n\nint main() {\n    int a, b;\n    scanf("%d %d", &a, &b);\n    printf("%d\\n", gcd(a, b));\n    return 0;\n}\n',
    tests: [
      { input: "12 18", out: "6" },
      { input: "17 5", out: "1" },
      { input: "100 75", out: "25" },
    ],
    hints: ["ইউক্লিডের পদ্ধতি: b শূন্য না হওয়া পর্যন্ত (a, b) = (b, a % b)।"],
    explain: "gcd(a, b) = gcd(b, a % b), আর gcd(a, 0) = a। রিকার্শন বা while লুপ — দুভাবেই লেখা যায়।",
  },
  {
    key: "py-even-odd",
    chapter: 5,
    lang: "python",
    level: 1,
    title: "Python: জোড় না বিজোড়",
    md: "একটি পূর্ণসংখ্যা ইনপুট নিয়ে `Even` বা `Odd` ছাপাও — একই কাজ Python-এ।",
    starter: "n = int(input())\n# এখানে লেখো\n",
    tests: [
      { input: "4", out: "Even" },
      { input: "-3", out: "Odd" },
    ],
    hints: ["Python-এ -3 % 2 এর মান 1 — C-এর থেকে আলাদা!"],
    explain: "Python-এ % এর ফল ভাজকের চিহ্ন অনুসরণ করে, তাই -3 % 2 = 1। n % 2 == 0 দিয়ে যাচাই দুই ভাষাতেই নিরাপদ।",
  },
  {
    key: "sql-top-students",
    chapter: 6,
    lang: "sql",
    level: 1,
    title: "SQL: ৮০-র বেশি পাওয়ারা",
    md: "student টেবিল থেকে যাদের marks 80-এর বেশি, তাদের name আর marks — বড় থেকে ছোট নম্বরে সাজিয়ে দেখাও।",
    starter: "SELECT \nFROM student\n",
    setup: "students",
    tests: [{ input: "", out: "SELECT name, marks FROM student WHERE marks > 80 ORDER BY marks DESC" }],
    hints: ["WHERE marks > 80", "ORDER BY marks DESC"],
    explain: "SELECT name, marks FROM student WHERE marks > 80 ORDER BY marks DESC; — ফলাফলের সারি ও ক্রম দুটোই মিলিয়ে দেখা হয়।",
  },
  {
    key: "sql-count-section",
    chapter: 6,
    lang: "sql",
    level: 2,
    title: "SQL: শাখাভিত্তিক গড়",
    md: "প্রতিটি section-এ কতজন শিক্ষার্থী আর তাদের গড় নম্বর দেখাও (কলাম: section, total, average)। section অনুযায়ী সাজাও।",
    starter: "SELECT section, \nFROM student\n",
    setup: "students",
    tests: [{ input: "", out: "SELECT section, COUNT(*) AS total, AVG(marks) AS average FROM student GROUP BY section ORDER BY section" }],
    hints: ["COUNT(*) আর AVG(marks)", "GROUP BY section"],
    explain: "GROUP BY দিয়ে শাখা অনুযায়ী দল বানিয়ে প্রতিটি দলে COUNT ও AVG হিসাব হয়।",
  },
];

export const challengeByKey = (k: string) => CHALLENGES.find((c) => c.key === k) ?? null;

/** Output matches when every line matches with trailing spaces ignored and trailing blank lines dropped. */
export function sameOutput(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .replace(/\r/g, "")
      .split("\n")
      .map((l) => l.replace(/\s+$/, ""))
      .join("\n")
      .replace(/\n+$/, "");
  return norm(a) === norm(b);
}
