/*
 * What the playground offers to start from: small complete programs, sorted by topic, each with something to
 * try. Every C and SQL one runs in the tests (c-run, sql-run). Loaded only by the playground and the labs.
 */
export type Sample = { title: string; code: string; input?: string; /** Something to change and watch. */ ask?: string };
export type SampleGroup = { group: string; items: Sample[] };

const c = (body: string, head = "") => `#include <stdio.h>\n${head}\nint main() {\n${body}    return 0;\n}\n`;

export const C_SAMPLES: SampleGroup[] = [
  {
    group: "ইনপুট ও হিসাব",
    items: [
      { title: "সেলসিয়াস থেকে ফারেনহাইট", input: "37", ask: "“মান বদলাও” খুলে 32 সংখ্যাটি নয়, ইনপুটে নানা তাপমাত্রা দাও। কোন মানে দুটি সমান হয়? -40 দিয়ে দেখো।", code: c('    float c, f;\n    scanf("%f", &c);\n    f = 9 * c / 5 + 32;\n    printf("%.1f C = %.1f F\\n", c, f);\n') },
      { title: "পূর্ণসংখ্যার ভাগ", ask: "a আর b বদলাও। কখন ভাগশেষ ০ হয়? দশমিকের ভাগফলের সঙ্গে মেলাও।", code: c('    int a = 17, b = 5;\n    printf("ভাগফল  %d\\n", a / b);\n    printf("ভাগশেষ %d\\n", a % b);\n    printf("দশমিকে %.2f\\n", (float) a / b);\n') },
    ],
  },
  {
    group: "শর্ত",
    items: [
      { title: "গ্রেড নির্ণয়", input: "72", ask: "ইনপুট ট্যাবে কয়েকটি নম্বর যোগ করো: 79, 80, 33, 32। সব ইনপুটে একসঙ্গে চালিয়ে সীমানার মানগুলো দেখো।", code: c('    int m;\n    scanf("%d", &m);\n    if (m >= 80) printf("A+\\n");\n    else if (m >= 70) printf("A\\n");\n    else if (m >= 60) printf("A-\\n");\n    else if (m >= 50) printf("B\\n");\n    else if (m >= 40) printf("C\\n");\n    else if (m >= 33) printf("D\\n");\n    else printf("F\\n");\n') },
      { title: "লিপ ইয়ার", input: "2028", ask: "1900, 2000, 2024 আর 2026 একসঙ্গে চালাও। 1900 কেন লিপ ইয়ার নয়?", code: c('    int y;\n    scanf("%d", &y);\n    if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)\n        printf("%d leap year\\n", y);\n    else\n        printf("%d not leap year\\n", y);\n') },
    ],
  },
  {
    group: "লুপ",
    items: [
      { title: "ধারার যোগফল", ask: "n-এর পাশের বোতামে চাপ দিলে ১০টি মান পরপর চলবে। n দ্বিগুণ হলে যোগফল কি দ্বিগুণ হয়?", code: c('    int i, n = 10, sum = 0;\n    for (i = 1; i <= n; i++) {\n        sum = sum + i;\n    }\n    printf("n = %d, sum = %d\\n", n, sum);\n') },
      { title: "নামতা", ask: "n সরাও, আর লুপের শেষ সীমা বদলাও। কোন লাইনগুলো সবুজ হয়?", code: c('    int i, n = 7;\n    for (i = 1; i <= 10; i++) {\n        printf("%d x %d = %d\\n", n, i, n * i);\n    }\n') },
      { title: "তারার ত্রিভুজ", ask: "n বাড়াও। তারপর ভেতরের লুপে `j <= i` বদলে `j <= n` করো।", code: c('    int i, j, n = 5;\n    for (i = 1; i <= n; i++) {\n        for (j = 1; j <= i; j++) {\n            printf("* ");\n        }\n        printf("\\n");\n    }\n') },
      { title: "গ.সা.গু.", input: "48 36", ask: "“ধাপে ধাপে দেখো” খুলে a আর b কীভাবে ছোট হয় দেখো। তারপর 17 5 দাও।", code: c('    int a, b, r;\n    scanf("%d %d", &a, &b);\n    while (b != 0) {\n        r = a % b;\n        a = b;\n        b = r;\n    }\n    printf("GCD = %d\\n", a);\n') },
    ],
  },
  {
    group: "অ্যারে ও ফাংশন",
    items: [
      { title: "সবচেয়ে বড় সংখ্যা", input: "5\n12 45 7 60 33", ask: "প্রথম সংখ্যাটি কয়টি মান আছে তা বলে। সব মান ঋণাত্মক দিলেও কি ঠিক উত্তর আসে?", code: c('    int a[50], i, n, max;\n    scanf("%d", &n);\n    for (i = 0; i < n; i++) scanf("%d", &a[i]);\n    max = a[0];\n    for (i = 1; i < n; i++) {\n        if (a[i] > max) max = a[i];\n    }\n    printf("max = %d\\n", max);\n') },
      { title: "ফ্যাক্টোরিয়াল ফাংশন", ask: "n ১২ পর্যন্ত বাড়াও। তারপর ১৩ দাও: আসল উত্তর ৬২২৭০২০৮০০, int-এ ধরে না।", code: c('    int n = 5;\n    printf("%d! = %d\\n", n, fact(n));\n', "\nint fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}\n") },
    ],
  },
];

export const PY_SAMPLES: SampleGroup[] = [
  {
    group: "শুরু",
    items: [
      { title: "ধারার যোগফল", ask: "n বদলাও। তারপর `n + 1`-এর বদলে শুধু `n` লিখে দেখো কী বাদ পড়ে।", code: 'n = 10\nsum = 0\nfor i in range(1, n + 1):\n    sum = sum + i\nprint("n =", n, " sum =", sum)\n' },
      { title: "জোড় না বিজোড়", input: "7", ask: "ইনপুট ট্যাবে 8, 0 আর -3 যোগ করে সব একসঙ্গে চালাও।", code: 'n = int(input())\nif n % 2 == 0:\n    print(n, "জোড়")\nelse:\n    print(n, "বিজোড়")\n' },
    ],
  },
  {
    group: "লুপ ও তালিকা",
    items: [
      { title: "ফিবোনাচ্চি", ask: "শুরুর দুটি মান a আর b বদলে দেখো, ধারা কীভাবে বদলায়।", code: "a = 0\nb = 1\nfor i in range(10):\n    print(a, end=' ')\n    a, b = b, a + b\n" },
      { title: "নম্বরের গড়", ask: "তালিকায় একটি নম্বর যোগ করো। গড় আর সর্বোচ্চ, দুটোই কি বদলায়?", code: 'marks = [85, 92, 67, 78, 45]\nprint("গড়:", sum(marks) / len(marks))\nprint("সর্বোচ্চ:", max(marks))\nprint("সাজানো:", sorted(marks))\n' },
    ],
  },
];

export const SQL_SAMPLES: SampleGroup[] = [
  {
    group: "টেবিল ও ডেটা",
    items: [
      { title: "নিজের টেবিল", ask: "আরেকটি সারি যোগ করো। তারপর একই id দুবার দিয়ে দেখো ডেটাবেজ কী বলে।", code: "DROP TABLE IF EXISTS friend;\nCREATE TABLE friend (id INTEGER PRIMARY KEY, name TEXT, city TEXT);\nINSERT INTO friend VALUES (1, 'রাফি', 'ঢাকা'), (2, 'মিতু', 'খুলনা'), (3, 'জাহিদ', 'ঢাকা');\nSELECT * FROM friend;\n" },
      { title: "বদলানো ও মোছা", ask: "UPDATE থেকে WHERE অংশটি মুছে চালাও। কয়টি সারি বদলাল?", code: "DROP TABLE IF EXISTS item;\nCREATE TABLE item (id INTEGER PRIMARY KEY, name TEXT, price INTEGER);\nINSERT INTO item VALUES (1, 'খাতা', 60), (2, 'কলম', 10), (3, 'ব্যাগ', 1200);\nUPDATE item SET price = 15 WHERE id = 2;\nDELETE FROM item WHERE price > 1000;\nSELECT * FROM item;\n" },
    ],
  },
  {
    group: "খোঁজা ও সাজানো",
    items: [
      { title: "শর্ত দিয়ে খোঁজা", ask: "`AND` বদলে `OR` করো। ফল বাড়ে না কমে?", code: "DROP TABLE IF EXISTS student;\nCREATE TABLE student (roll INTEGER PRIMARY KEY, name TEXT, section TEXT, marks INTEGER);\nINSERT INTO student VALUES (1, 'রাফি', 'A', 85), (2, 'মিতু', 'B', 92), (3, 'রহিম', 'A', 67), (4, 'সাদিয়া', 'B', 78);\nSELECT name, marks FROM student\nWHERE section = 'B' AND marks > 80\nORDER BY marks DESC;\n" },
    ],
  },
];

/* ---------- guided experiments of the web and SQL labs ---------- */

export const SQL_EXPERIMENTS: { title: string; ask: string; see: string; preset: string; sql: string; fails?: boolean }[] = [
  { title: "সীমানার মান", preset: "students", sql: "SELECT name, marks FROM student\nWHERE marks >= 85;", ask: "চালাও, কারা এল দেখো। এবার `>=` বদলে শুধু `>` করো। কে বাদ পড়ল?", see: "রাফির নম্বর ঠিক ৮৫। `>=` সমানকেও নেয়, `>` নেয় না, তাই রাফি বাদ পড়ে।" },
  { title: "AND না OR", preset: "students", sql: "SELECT * FROM student\nWHERE section = 'A' AND marks > 80;", ask: "`AND` দিয়ে কয়টি সারি আসে? এবার `OR` দাও।", see: "`AND`-এ দুটি শর্তই মিলতে হয়, তাই ১টি সারি। `OR`-এ একটি মিললেই হয়, তাই ৫টি।" },
  { title: "NULL খোঁজা", preset: "shop", sql: "SELECT * FROM product\nWHERE stock = NULL;", ask: "জ্যামিতি বক্সের stock লেখা নেই (NULL)। এই কোয়েরি কি সেটা পায়? এবার `= NULL` বদলে `IS NULL` লেখো।", see: "NULL মানে মান জানা নেই, তাই কিছুর সঙ্গেই সমান হয় না, নিজের সঙ্গেও না। `IS NULL` লিখলে তবেই সারিটি আসে।" },
  { title: "WHERE ভুলে গেলে", preset: "students", sql: "UPDATE student SET marks = 100;\nSELECT * FROM student;", ask: "শুধু ১০৫ রোলের নম্বর বদলানোর কথা ছিল। চালিয়ে দেখো কয়টি সারি বদলাল। ডেটা আবার আগের মতো করে `WHERE roll = 105` যোগ করো।", see: "`WHERE` না থাকলে `UPDATE` টেবিলের সব সারিতে কাজ করে, এখানে ৮টিতেই। `DELETE`-ও তাই: শর্ত ছাড়া সব মুছে যায়।" },
  { title: "একই রোল দুবার", preset: "students", sql: "INSERT INTO student VALUES (101, 'নতুন', 'A', 70);", fails: true, ask: "১০১ রোলে রাফি আছে। আরেকজনকে একই রোল দিলে কী হয়? তারপর ১০৯ দাও।", see: "roll প্রাইমারি কী, তাই একই মান দুবার বসে না, ডেটাবেজ নিজে আটকে দেয়। ১০৯ খালি, তাই বসে যায়।" },
  { title: "দল করে হিসাব (সিলেবাসের বাইরে)", preset: "students", sql: "SELECT section, COUNT(*), AVG(marks) FROM student\nGROUP BY section;", ask: "কোন শাখায় কতজন, গড় কত? `AVG` বদলে `MAX` লিখে দেখো।", see: "`GROUP BY` একই শাখার সারিগুলো এক দলে আনে, তারপর প্রতি দলের জন্য একটি করে সারি দেয়। B শাখার গড় সবচেয়ে বেশি, ৮১।" },
];

const page = (body: string) => `<!DOCTYPE html>\n<html>\n<head>\n  <title>পরীক্ষা</title>\n</head>\n<body>\n${body}</body>\n</html>\n`;

export const WEB_EXPERIMENTS: { title: string; ask: string; see: string; html: string; css?: string }[] = [
  { title: "ঘর জোড়া দেওয়া", html: page('  <table border="1" cellpadding="8">\n    <tr><th colspan="2">নাম</th><th>নম্বর</th></tr>\n    <tr><td>রাফি</td><td>আহমেদ</td><td>85</td></tr>\n    <tr><td>মিতু</td><td>রহমান</td><td>92</td></tr>\n  </table>\n'), ask: "“মান বদলাও” খুলে colspan ৩ করো, তারপর ১। টেবিল কোথায় ভাঙে?", see: "colspan বলে ঘরটি কয় কলাম জুড়ে থাকবে। ৩ দিলে প্রথম সারিতে মোট ৪ কলাম হয়ে যায়, ১ দিলে হয় ২, নিচে আছে ৩। এক সারির সব ঘরের যোগফল কলামের সংখ্যার সমান হতে হয়।" },
  { title: "তালিকার চিহ্ন", html: page('  <ol type="1" start="1">\n    <li>ভূমিকা</li>\n    <li>আলোচনা</li>\n    <li>উপসংহার</li>\n  </ol>\n'), ask: "type বদলে A, a, I, i দাও। এবার start ৪ করো। type=\"A\" হলে ৪ কীভাবে দেখায়?", see: "type ঠিক করে চিহ্নের ধরন, start ঠিক করে কোথা থেকে গোনা শুরু। start সব সময় সংখ্যা, তাই ৪ আর A মিলে প্রথম চিহ্ন হয় D।" },
  { title: "উল্টো ক্রমে বন্ধ", html: page("  <p><b>মোটা <i>মোটা ও বাঁকা</b> এটুকু?</i></p>\n"), ask: "`<b>` আগে খোলা, আগেই বন্ধ হয়েছে। “এটুকু?” কেমন দেখায়? “গঠন ও ভুল” দেখে ঠিক করো।", see: "ব্রাউজার ভুল সামলে নিয়ে শেষ অংশটি শুধু বাঁকা দেখায়। নিয়ম হলো, যেটি পরে খোলা সেটি আগে বন্ধ: `<b><i>…</i></b>`।" },
  { title: "রেডিও বোতামের name", html: page('  <form>\n    <p>তোমার বিভাগ?</p>\n    <input type="radio" name="dept" value="sci"> বিজ্ঞান<br>\n    <input type="radio" name="dept" value="hum"> মানবিক<br>\n    <input type="radio" name="dept" value="bus"> ব্যবসায় শিক্ষা\n  </form>\n'), ask: "পাশের পেজে একটির বেশি বাছতে পারো? এবার একটির name বদলে আবার চেষ্টা করো।", see: "একই name হলে বোতামগুলো এক দল, তাই একটিই বাছা যায়। name আলাদা হলে সেটি আর দলে থাকে না, একসঙ্গে দুটি বাছা যায়।" },
  { title: "ছবির মাপ", html: page('  <img src="/apple-icon.png" alt="লোগো" width="200" height="60">\n  <p>নিচেরটিতে শুধু width আছে।</p>\n  <img src="/apple-icon.png" alt="লোগো" width="120">\n'), ask: "উপরের ছবি চ্যাপ্টা কেন? height সরিয়ে দাও, অথবা width-এর সমান করো।", see: "দুটো মাপ দিলে ব্রাউজার ঠিক সেই মাপেই টেনে বসায়, তাই অনুপাত ভাঙে। একটি দিলে অন্যটি নিজে হিসাব করে, ছবি ঠিক থাকে।" },
  { title: "ফাঁকা জায়গা (সিলেবাসের বাইরে)", html: page('  <div class="box">বাক্স</div>\n  <div class="box">বাক্স</div>\n'), css: ".box {\n  background: #ffe08a;\n  border: 2px solid #333333;\n  padding: 16px;\n  margin: 12px;\n}\n", ask: "CSS ট্যাবে গিয়ে “মান বদলাও” থেকে padding আর margin আলাদা করে বাড়াও। কোনটিতে রঙিন অংশ বড় হয়?", see: "padding বর্ডারের ভেতরের ফাঁকা জায়গা, তাই রঙিন অংশ বড় হয়। margin বর্ডারের বাইরের, তাই বাক্সগুলো দূরে সরে।" },
];
