import type { Challenge } from "../types";

/* C challenges. A program is given as what reads the input (the learner starts with it) and the rest (the sample solution). */
const prog = (lines: string) => `#include <stdio.h>\n\nint main() {\n${lines.trim().split("\n").map((l) => (l ? "    " + l : l)).join("\n")}\n    return 0;\n}\n`;
type Row = { key: string; level: 1 | 2 | 3; title: string; md: string; read: string; rest: string; tests: [string, string][]; hints: string[]; explain: string };
const c = ({ read, rest, tests, ...x }: Row): Challenge => ({ ...x, chapter: 5, lang: "c", starter: prog(`${read}\n// এখানে লেখো`), solution: prog(`${read}\n${rest}`), tests: tests.map(([input, out]) => ({ input, out })) });

export const C_CHALLENGES: Challenge[] = [
  c({
    key: "c-rectangle", level: 1, title: "আয়তক্ষেত্রের ক্ষেত্রফল ও পরিসীমা",
    md: "দৈর্ঘ্য ও প্রস্থ (পূর্ণসংখ্যা) ইনপুট নাও। এক লাইনে আগে ক্ষেত্রফল, তারপর পরিসীমা ছাপাও।",
    read: String.raw`int l, w;
scanf("%d %d", &l, &w);`,
    rest: String.raw`printf("%d %d\n", l * w, 2 * (l + w));`,
    tests: [["5 3", "15 16"], ["10 10", "100 40"], ["1 7", "7 16"]],
    hints: ["ক্ষেত্রফল = দৈর্ঘ্য × প্রস্থ, পরিসীমা = 2 × (দৈর্ঘ্য + প্রস্থ)।", "এক printf-এ দুটি %d দিয়ে দুটি মানই ছাপানো যায়।"],
    explain: "2 * (l + w)-এ বন্ধনী না দিলে আগে 2 * l হতো, পরে w যোগ হতো। তাই উত্তর ভুল আসত।",
  }),
  c({
    key: "c-swap", level: 1, title: "দুটি মান অদলবদল",
    md: "a ও b ইনপুট নিয়ে চলক দুটির মান অদলবদল করো, তারপর a ও b ছাপাও।",
    read: String.raw`int a, b;
scanf("%d %d", &a, &b);`,
    rest: String.raw`int t = a;
a = b;
b = t;
printf("%d %d\n", a, b);`,
    tests: [["3 8", "8 3"], ["-1 5", "5 -1"], ["4 4", "4 4"]],
    hints: ["সরাসরি a = b লিখলে a-এর আগের মান হারিয়ে যায়।", "আগে a-এর মান তৃতীয় একটি চলকে রাখো।"],
    explain: "t-তে a-এর পুরোনো মান থাকে। তাই a বদলে যাওয়ার পরও b সেই মান পায়।",
  }),
  c({
    key: "c-celsius", level: 1, title: "সেলসিয়াস থেকে ফারেনহাইট",
    md: "সেলসিয়াস তাপমাত্রা ইনপুট নিয়ে ফারেনহাইটে ছাপাও, দশমিকের পর এক ঘর। সূত্র: F = 9C/5 + 32।",
    read: String.raw`float c;
scanf("%f", &c);`,
    rest: String.raw`float f = 9 * c / 5 + 32;
printf("%.1f\n", f);`,
    tests: [["37", "98.6"], ["0", "32.0"], ["-40", "-40.0"], ["36.5", "97.7"]],
    hints: ["এক ঘর দশমিক ছাপাতে %.1f লেখো।", "9 / 5 আলাদা করে লিখলে দুটি পূর্ণসংখ্যার ভাগ হয়ে 1 আসে। আগে 9 * c করো।"],
    explain: "c একটি float, তাই 9 * c ভগ্নাংশ ধরে রাখে। 9 / 5 * c লিখলে 1 * c হয়ে যেত।",
  }),
  c({
    key: "c-triangle-area", level: 1, title: "ত্রিভুজের ক্ষেত্রফল",
    md: "ভূমি ও উচ্চতা ইনপুট নিয়ে ত্রিভুজের ক্ষেত্রফল ছাপাও, দশমিকের পর দুই ঘর।",
    read: String.raw`float b, h;
scanf("%f %f", &b, &h);`,
    rest: String.raw`printf("%.2f\n", 0.5 * b * h);`,
    tests: [["10 5", "25.00"], ["3 7", "10.50"], ["2.5 4", "5.00"]],
    hints: ["ক্ষেত্রফল = ½ × ভূমি × উচ্চতা।", "½ লিখতে 0.5 ব্যবহার করো।"],
    explain: "1/2 লিখলে C-তে পূর্ণসংখ্যার ভাগ হয়ে 0 আসে, তখন সব উত্তর 0.00 হয়।",
  }),
  c({
    key: "c-average-three", level: 1, title: "তিনটি সংখ্যার গড়",
    md: "তিনটি পূর্ণসংখ্যা ইনপুট নিয়ে গড় ছাপাও, দশমিকের পর দুই ঘর।",
    read: String.raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);`,
    rest: String.raw`printf("%.2f\n", (a + b + c) / 3.0);`,
    tests: [["1 2 4", "2.33"], ["5 5 5", "5.00"], ["-3 0 4", "0.33"]],
    hints: ["আগে যোগফল, তারপর ভাগ। যোগে বন্ধনী দাও।", "3-এর বদলে 3.0 দিয়ে ভাগ করলে ভগ্নাংশ থাকে।"],
    explain: "যোগফল int হলেও 3.0 দিয়ে ভাগ করায় পুরো হিসাব দশমিকে হয়।",
  }),
  c({
    key: "c-interest", level: 1, title: "সরল মুনাফা",
    md: "আসল P, শতকরা বার্ষিক হার r ও বছর n ইনপুট নিয়ে সরল মুনাফা ছাপাও, দশমিকের পর দুই ঘর।",
    read: String.raw`float p, r, n;
scanf("%f %f %f", &p, &r, &n);`,
    rest: String.raw`printf("%.2f\n", p * r * n / 100);`,
    tests: [["10000 5 2", "1000.00"], ["2500 8 3", "600.00"], ["1200 7.5 1", "90.00"]],
    hints: ["মুনাফা = P × n × r / 100।", "হার দশমিকে আসতে পারে, তাই চলকগুলো float।"],
    explain: "সব চলক float হওয়ায় 7.5-এর মতো হারেও ঠিক উত্তর আসে।",
  }),
  c({
    key: "c-sign", level: 1, title: "ধনাত্মক, ঋণাত্মক না শূন্য",
    md: "একটি পূর্ণসংখ্যা ইনপুট নিয়ে `Positive`, `Negative` বা `Zero` ছাপাও।",
    read: String.raw`int n;
scanf("%d", &n);`,
    rest: String.raw`if (n > 0)
    printf("Positive\n");
else if (n < 0)
    printf("Negative\n");
else
    printf("Zero\n");`,
    tests: [["12", "Positive"], ["-5", "Negative"], ["0", "Zero"]],
    hints: ["তিনটি পথ লাগবে: if, else if, else।", "দুটি শর্তই মিথ্যা হলে বাকি থাকে শুধু 0।"],
    explain: "শেষ else-এ আলাদা শর্ত লাগে না, কারণ সেখানে পৌঁছালে n অবশ্যই 0।",
  }),
  c({
    key: "c-leap-year", level: 1, title: "অধিবর্ষ কি না",
    md: "একটি সাল ইনপুট নাও। অধিবর্ষ হলে `Leap year`, না হলে `Not leap year` ছাপাও।",
    read: String.raw`int y;
scanf("%d", &y);`,
    rest: String.raw`if ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)
    printf("Leap year\n");
else
    printf("Not leap year\n");`,
    tests: [["2024", "Leap year"], ["2027", "Not leap year"], ["1900", "Not leap year"], ["2000", "Leap year"]],
    hints: ["4 দিয়ে বিভাজ্য হলেই হয় না, শতাব্দীর সাল আলাদা।", "শতাব্দীর সাল অধিবর্ষ হয় শুধু 400 দিয়ে বিভাজ্য হলে।"],
    explain: "1900 সাল 4 দিয়ে বিভাজ্য, কিন্তু 400 দিয়ে নয়। তাই এটি অধিবর্ষ নয়, 2000 অধিবর্ষ।",
  }),
  c({
    key: "c-countdown", level: 1, title: "উল্টো গণনা",
    md: "n ইনপুট নিয়ে n থেকে 1 পর্যন্ত এক লাইনে ছাপাও, মাঝে একটি করে ফাঁকা।",
    read: String.raw`int n, i;
scanf("%d", &n);`,
    rest: String.raw`for (i = n; i >= 1; i--)
    printf("%d ", i);`,
    tests: [["5", "5 4 3 2 1"], ["1", "1"], ["10", "10 9 8 7 6 5 4 3 2 1"]],
    hints: ["লুপ শুরু হবে n থেকে, শেষ হবে 1-এ।", "প্রতিবার i এক করে কমবে: i--।"],
    explain: "শর্ত i >= 1, তাই 1 ছাপানোর পর i যখন 0 হয় তখন লুপ থামে।",
  }),
  c({
    key: "c-times-table", level: 1, title: "নামতা",
    md: "n ইনপুট নিয়ে n-এর নামতা 1 থেকে 10 পর্যন্ত ছাপাও। প্রতিটি লাইন হবে `7 x 1 = 7` এমন।",
    read: String.raw`int n, i;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= 10; i++)
    printf("%d x %d = %d\n", n, i, n * i);`,
    tests: [["7", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `7 x ${i} = ${7 * i}`).join("\n")], ["12", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `12 x ${i} = ${12 * i}`).join("\n")]],
    hints: ["1 থেকে 10 পর্যন্ত একটি for লুপ।", "এক printf-এ তিনটি %d: n, i আর n * i।"],
    explain: "n একই থাকে, i বদলায়। তাই প্রতি লাইনে নতুন গুণফল আসে।",
  }),
  c({
    key: "c-grade", level: 2, title: "নম্বর থেকে গ্রেড",
    md: "0 থেকে 100-এর মধ্যে নম্বর ইনপুট নিয়ে লেটার গ্রেড ছাপাও: 80+ `A+`, 70+ `A`, 60+ `A-`, 50+ `B`, 40+ `C`, 33+ `D`, না হলে `F`।",
    read: String.raw`int m;
scanf("%d", &m);`,
    rest: String.raw`if (m >= 80) printf("A+\n");
else if (m >= 70) printf("A\n");
else if (m >= 60) printf("A-\n");
else if (m >= 50) printf("B\n");
else if (m >= 40) printf("C\n");
else if (m >= 33) printf("D\n");
else printf("F\n");`,
    tests: [["80", "A+"], ["79", "A"], ["60", "A-"], ["50", "B"], ["40", "C"], ["33", "D"], ["32", "F"]],
    hints: ["বড় নম্বর থেকে ছোটর দিকে শর্ত সাজাও।", "79 দিলে প্রথম শর্ত মিথ্যা, দ্বিতীয়টি সত্য হওয়া চাই।"],
    explain: "ওপর থেকে প্রথম যে শর্ত মেলে, শুধু সেটিই চলে। ছোট নম্বর থেকে শুরু করলে 95-ও D হয়ে যেত।",
  }),
  c({
    key: "c-sum-even", level: 2, title: "জোড় সংখ্যার যোগফল",
    md: "n ইনপুট নিয়ে 1 থেকে n পর্যন্ত সব জোড় সংখ্যার যোগফল ছাপাও।",
    read: String.raw`int n, i, sum = 0;
scanf("%d", &n);`,
    rest: String.raw`for (i = 2; i <= n; i += 2)
    sum += i;
printf("%d\n", sum);`,
    tests: [["10", "30"], ["7", "12"], ["1", "0"], ["100", "2550"]],
    hints: ["প্রথম জোড় সংখ্যা 2, পরেরটি 2 বেশি।", "i++ এর বদলে i += 2 লিখলে বিজোড়গুলো আর আসে না।"],
    explain: "2 থেকে শুরু করে দুই করে বাড়ানোয় আলাদা করে জোড় যাচাই করতে হয় না। n = 1 হলে লুপ একবারও চলে না।",
  }),
  c({
    key: "c-odd-series", level: 2, title: "ধারা: 1 + 3 + 5 + … + n",
    md: "n ইনপুট নিয়ে 1 + 3 + 5 + … ধারার যোগফল ছাপাও, যেখানে শেষ পদ n-এর বেশি নয়।",
    read: String.raw`int n, i, sum = 0;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= n; i += 2)
    sum += i;
printf("%d\n", sum);`,
    tests: [["9", "25"], ["10", "25"], ["1", "1"], ["99", "2500"]],
    hints: ["প্রথম পদ 1, সাধারণ অন্তর 2।", "পদ n ছাড়িয়ে গেলে লুপ থামবে।"],
    explain: "i-এর শুরু, শেষ আর বৃদ্ধি বদলালেই এই এক লুপে অন্য ধারারও যোগফল হয়।",
  }),
  c({
    key: "c-square-series", level: 2, title: "ধারা: 1² + 2² + … + n²",
    md: "n ইনপুট নিয়ে প্রথম n টি স্বাভাবিক সংখ্যার বর্গের যোগফল ছাপাও।",
    read: String.raw`int n, i, sum = 0;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= n; i++)
    sum += i * i;
printf("%d\n", sum);`,
    tests: [["3", "14"], ["1", "1"], ["10", "385"]],
    hints: ["C-তে ^ দিয়ে ঘাত হয় না। বর্গ লেখো i * i।", "প্রতিবার sum-এ i * i যোগ করো।"],
    explain: "উত্তর মিলিয়ে দেখার সূত্র: n(n + 1)(2n + 1) / 6। n = 10 হলে 385।",
  }),
  c({
    key: "c-power", level: 2, title: "ঘাত নির্ণয়",
    md: "a ও b (b ≥ 0) ইনপুট নিয়ে লুপ দিয়ে a-এর ঘাত b বের করে ছাপাও।",
    read: String.raw`int a, b, i, p = 1;
scanf("%d %d", &a, &b);`,
    rest: String.raw`for (i = 1; i <= b; i++)
    p = p * a;
printf("%d\n", p);`,
    tests: [["2 10", "1024"], ["5 0", "1"], ["3 4", "81"], ["-2 3", "-8"]],
    hints: ["a-কে b বার গুণ করতে হবে।", "গুণফলের শুরু 1, কারণ 0 দিলে সব গুণফল 0 হয়।"],
    explain: "b = 0 হলে লুপ চলে না, p থাকে 1। যেকোনো সংখ্যার ঘাত 0 হলে মান 1, তাই এটিও ঠিক।",
  }),
  c({
    key: "c-digit-sum", level: 2, title: "অঙ্কগুলোর যোগফল",
    md: "একটি ধনাত্মক পূর্ণসংখ্যা ইনপুট নিয়ে তার অঙ্কগুলোর যোগফল ছাপাও।",
    read: String.raw`int n, sum = 0;
scanf("%d", &n);`,
    rest: String.raw`while (n > 0) {
    sum += n % 10;
    n /= 10;
}
printf("%d\n", sum);`,
    tests: [["1234", "10"], ["7", "7"], ["9009", "18"]],
    hints: ["n % 10 দিলে শেষ অঙ্ক পাওয়া যায়।", "n / 10 করলে শেষ অঙ্কটি বাদ পড়ে। n শূন্য হওয়া পর্যন্ত চালাও।"],
    explain: "কয়টি অঙ্ক আছে আগে জানা নেই, তাই for-এর চেয়ে while সুবিধার।",
  }),
  c({
    key: "c-fibonacci", level: 2, title: "ফিবোনাচি ধারা",
    md: "n (n ≥ 1) ইনপুট নিয়ে ফিবোনাচি ধারার প্রথম n টি পদ এক লাইনে ছাপাও। ধারা শুরু 0, 1 দিয়ে।",
    read: String.raw`int n, i, a = 0, b = 1, next;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= n; i++) {
    printf("%d ", a);
    next = a + b;
    a = b;
    b = next;
}`,
    tests: [["7", "0 1 1 2 3 5 8"], ["1", "0"], ["2", "0 1"]],
    hints: ["প্রতিটি পদ আগের দুটি পদের যোগফল।", "a ছাপাও, তারপর a আর b-কে এক ঘর এগিয়ে দাও।"],
    explain: "next-এ যোগফল রেখে তবেই a আর b বদলাতে হয়। ক্রম উল্টে দিলে ধারা ভেঙে যায়।",
  }),
  c({
    key: "c-star-triangle", level: 2, title: "তারার ত্রিভুজ",
    md: "n ইনপুট নিয়ে n লাইনের ত্রিভুজ ছাপাও: প্রথম লাইনে একটি `*`, দ্বিতীয়টিতে দুটি, এভাবে।",
    read: String.raw`int n, i, j;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= n; i++) {
    for (j = 1; j <= i; j++)
        printf("*");
    printf("\n");
}`,
    tests: [["3", "*\n**\n***"], ["1", "*"], ["5", "*\n**\n***\n****\n*****"]],
    hints: ["একটি লুপের ভেতরে আরেকটি লুপ লাগবে।", "বাইরেরটি লাইন গোনে, ভেতরেরটি সেই লাইনের তারা।"],
    explain: "ভেতরের লুপ শেষ হলে তবেই নতুন লাইন। printf(\"\\n\") ভেতরে দিলে প্রতিটি তারা আলাদা লাইনে যেত।",
  }),
  c({
    key: "c-number-triangle", level: 2, title: "সংখ্যার ত্রিভুজ",
    md: "n (n ≤ 9) ইনপুট নিয়ে ছাপাও: প্রথম লাইনে `1`, দ্বিতীয়টিতে `12`, তৃতীয়টিতে `123`, এভাবে।",
    read: String.raw`int n, i, j;
scanf("%d", &n);`,
    rest: String.raw`for (i = 1; i <= n; i++) {
    for (j = 1; j <= i; j++)
        printf("%d", j);
    printf("\n");
}`,
    tests: [["4", "1\n12\n123\n1234"], ["1", "1"], ["2", "1\n12"]],
    hints: ["তারার ত্রিভুজের মতোই, শুধু তারার জায়গায় সংখ্যা।", "ছাপাতে হবে ভেতরের লুপের চলক j।"],
    explain: "j-এর বদলে i ছাপালে পেতে 1, 22, 333। কোন চলক ছাপছ তার ওপরই নকশা নির্ভর করে।",
  }),
  c({
    key: "c-array-largest", level: 2, title: "অ্যারের সবচেয়ে বড় মান",
    md: "প্রথমে n (n ≤ 50), তারপর n টি পূর্ণসংখ্যা ইনপুট নিয়ে সবচেয়ে বড়টি ছাপাও।",
    read: String.raw`int n, i, a[50];
scanf("%d", &n);
for (i = 0; i < n; i++)
    scanf("%d", &a[i]);`,
    rest: String.raw`int max = a[0];
for (i = 1; i < n; i++)
    if (a[i] > max)
        max = a[i];
printf("%d\n", max);`,
    tests: [["5\n3 9 2 8 7", "9"], ["3\n-5 -2 -9", "-2"], ["1\n4", "4"]],
    hints: ["শুরুতে অ্যারের প্রথম মানকে বড় ধরো।", "max = 0 দিয়ে শুরু করলে সব মান ঋণাত্মক হলে ভুল হবে।"],
    explain: "max-এ সব সময় এ পর্যন্ত দেখা সবচেয়ে বড় মান থাকে। তাই একবার ঘুরলেই উত্তর।",
  }),
  c({
    key: "c-search", level: 2, title: "অ্যারেতে খোঁজা",
    md: "প্রথমে n (n ≤ 50), তারপর n টি পূর্ণসংখ্যা, শেষে x ইনপুট নাও। x প্রথম কত নম্বরে আছে (1 থেকে গুনে) ছাপাও, না থাকলে `Not found`।",
    read: String.raw`int n, x, i, a[50];
scanf("%d", &n);
for (i = 0; i < n; i++)
    scanf("%d", &a[i]);
scanf("%d", &x);`,
    rest: String.raw`int place = 0;
for (i = 0; i < n; i++)
    if (a[i] == x) {
        place = i + 1;
        break;
    }
if (place)
    printf("%d\n", place);
else
    printf("Not found\n");`,
    tests: [["5\n4 8 15 16 23\n15", "3"], ["4\n2 7 7 1\n7", "2"], ["3\n1 2 3\n9", "Not found"]],
    hints: ["একে একে প্রতিটি মান x-এর সঙ্গে মেলাও। পেলে break।", "অ্যারের ঘর 0 থেকে শুরু, তাই উত্তরে 1 যোগ করতে হবে।"],
    explain: "place 0 মানে পাওয়া যায়নি। break থাকায় একই মান দুবার থাকলে প্রথমটিই থাকে।",
  }),
  c({
    key: "c-lcm", level: 2, title: "লসাগু",
    md: "দুটি ধনাত্মক পূর্ণসংখ্যা ইনপুট নিয়ে তাদের লসাগু ছাপাও।",
    read: String.raw`int a, b;
scanf("%d %d", &a, &b);`,
    rest: String.raw`int x = a, y = b, t;
while (y != 0) {
    t = x % y;
    x = y;
    y = t;
}
printf("%d\n", a / x * b);`,
    tests: [["4 6", "12"], ["7 5", "35"], ["12 36", "36"]],
    hints: ["লসাগু = a × b ÷ গসাগু।", "গসাগু বের করতে a ও b-এর কপি ব্যবহার করো, আসল মান শেষে লাগবে।"],
    explain: "আগে ভাগ, পরে গুণ করায় মাঝের গুণফল int-এর সীমা ছাড়ানোর ভয় কমে।",
  }),
  c({
    key: "c-vowel", level: 2, title: "Vowel না Consonant",
    md: "একটি ইংরেজি অক্ষর ইনপুট নিয়ে `Vowel` বা `Consonant` ছাপাও। বড় ও ছোট দুই হাতের অক্ষরই আসতে পারে।",
    read: String.raw`char ch;
scanf("%c", &ch);`,
    rest: String.raw`switch (ch) {
    case 'a': case 'e': case 'i': case 'o': case 'u':
    case 'A': case 'E': case 'I': case 'O': case 'U':
        printf("Vowel\n");
        break;
    default:
        printf("Consonant\n");
}`,
    tests: [["a", "Vowel"], ["E", "Vowel"], ["k", "Consonant"], ["Z", "Consonant"]],
    hints: ["অক্ষর একক উদ্ধৃতিতে লিখতে হয়: 'a'।", "switch-এ একই কাজের কয়েকটি case পরপর বসানো যায়।"],
    explain: "break না দিলে Vowel ছাপার পর default-ও চলত। একই কাজ if আর || দিয়েও হয়।",
  }),
  c({
    key: "c-valid-triangle", level: 2, title: "ত্রিভুজ হয় কি না",
    md: "তিনটি বাহুর দৈর্ঘ্য ইনপুট নাও। ত্রিভুজ আঁকা গেলে `Yes`, না হলে `No` ছাপাও।",
    read: String.raw`int a, b, c;
scanf("%d %d %d", &a, &b, &c);`,
    rest: String.raw`if (a + b > c && b + c > a && c + a > b)
    printf("Yes\n");
else
    printf("No\n");`,
    tests: [["3 4 5", "Yes"], ["1 2 3", "No"], ["7 2 3", "No"], ["6 6 6", "Yes"]],
    hints: ["যেকোনো দুই বাহুর যোগফল তৃতীয়টির চেয়ে বড় হতে হয়।", "তিনটি শর্তই একসঙ্গে সত্য হওয়া চাই: &&।"],
    explain: "1, 2, 3 দিলে 1 + 2 = 3, বড় নয়। তাই এটি সরলরেখা, ত্রিভুজ নয়।",
  }),
  c({
    key: "c-palindrome", level: 3, title: "উল্টালেও একই",
    md: "একটি ধনাত্মক পূর্ণসংখ্যা ইনপুট নাও। উল্টালে একই থাকলে `Palindrome`, না হলে `Not palindrome` ছাপাও।",
    read: String.raw`int n;
scanf("%d", &n);`,
    rest: String.raw`int first = n, rev = 0;
while (n > 0) {
    rev = rev * 10 + n % 10;
    n /= 10;
}
if (rev == first)
    printf("Palindrome\n");
else
    printf("Not palindrome\n");`,
    tests: [["1221", "Palindrome"], ["123", "Not palindrome"], ["5", "Palindrome"], ["10", "Not palindrome"]],
    hints: ["আগে সংখ্যাটি উল্টাও: rev = rev * 10 + n % 10।", "লুপ শেষে n শূন্য হয়ে যায়, তাই আসল মান আগেই অন্য চলকে রাখো।"],
    explain: "তুলনা করতে হয় first-এর সঙ্গে, n-এর সঙ্গে নয়। এই ভুলটিই সবচেয়ে বেশি হয়।",
  }),
  c({
    key: "c-armstrong", level: 3, title: "আর্মস্ট্রং সংখ্যা",
    md: "তিন অঙ্কের একটি সংখ্যা ইনপুট নাও। অঙ্কগুলোর ঘনের যোগফল সংখ্যাটির সমান হলে `Armstrong`, না হলে `Not Armstrong` ছাপাও।",
    read: String.raw`int n;
scanf("%d", &n);`,
    rest: String.raw`int m = n, d, sum = 0;
while (m > 0) {
    d = m % 10;
    sum += d * d * d;
    m /= 10;
}
if (sum == n)
    printf("Armstrong\n");
else
    printf("Not Armstrong\n");`,
    tests: [["153", "Armstrong"], ["370", "Armstrong"], ["100", "Not Armstrong"], ["999", "Not Armstrong"]],
    hints: ["153 = 1³ + 5³ + 3³।", "অঙ্ক আলাদা করার কাজ n-এর কপিতে করো।"],
    explain: "কাজ হয় m-এ, তাই শেষে n অক্ষত থাকে আর সরাসরি তুলনা করা যায়।",
  }),
  c({
    key: "c-perfect", level: 3, title: "নিখুঁত সংখ্যা",
    md: "n (n ≥ 2) ইনপুট নাও। n ছাড়া তার সব উৎপাদকের যোগফল n-এর সমান হলে `Perfect`, না হলে `Not perfect` ছাপাও।",
    read: String.raw`int n;
scanf("%d", &n);`,
    rest: String.raw`int i, sum = 0;
for (i = 1; i <= n / 2; i++)
    if (n % i == 0)
        sum += i;
if (sum == n)
    printf("Perfect\n");
else
    printf("Not perfect\n");`,
    tests: [["6", "Perfect"], ["28", "Perfect"], ["12", "Not perfect"], ["7", "Not perfect"]],
    hints: ["6-এর উৎপাদক 1, 2, 3। যোগফল 6।", "n-এর অর্ধেকের বেশি কোনো সংখ্যা n-এর উৎপাদক হয় না (n নিজে ছাড়া)।"],
    explain: "n / 2 পর্যন্ত দেখলেই চলে, তাতে অর্ধেক কাজ বাঁচে।",
  }),
  c({
    key: "c-primes-upto", level: 3, title: "n পর্যন্ত মৌলিক সংখ্যা",
    md: "n (n ≥ 2) ইনপুট নিয়ে 2 থেকে n পর্যন্ত সব মৌলিক সংখ্যা এক লাইনে ছাপাও।",
    read: String.raw`int n, i, j;
scanf("%d", &n);`,
    rest: String.raw`for (i = 2; i <= n; i++) {
    int prime = 1;
    for (j = 2; j * j <= i; j++)
        if (i % j == 0) {
            prime = 0;
            break;
        }
    if (prime)
        printf("%d ", i);
}`,
    tests: [["20", "2 3 5 7 11 13 17 19"], ["2", "2"], ["10", "2 3 5 7"]],
    hints: ["একটি সংখ্যা মৌলিক কি না সেই কাজটি আরেকটি লুপের ভেতরে বসাও।", "প্রতিটি নতুন i-এর জন্য prime আবার 1 করতে হবে।"],
    explain: "j * j <= i পর্যন্ত দেখলেই হয়। বড় একটি উৎপাদক থাকলে ছোট আরেকটি আগেই ধরা পড়ত।",
  }),
  c({
    key: "c-to-binary", level: 3, title: "দশমিক থেকে বাইনারি",
    md: "একটি ধনাত্মক দশমিক পূর্ণসংখ্যা ইনপুট নিয়ে তার বাইনারি রূপ ছাপাও।",
    read: String.raw`int n;
scanf("%d", &n);`,
    rest: String.raw`int bit[32], k = 0, i;
while (n > 0) {
    bit[k] = n % 2;
    k++;
    n /= 2;
}
for (i = k - 1; i >= 0; i--)
    printf("%d", bit[i]);
printf("\n");`,
    tests: [["10", "1010"], ["1", "1"], ["255", "11111111"], ["64", "1000000"]],
    hints: ["হাতে করার মতোই: বারবার 2 দিয়ে ভাগ, ভাগশেষ লিখে রাখা।", "ভাগশেষগুলো অ্যারেতে রেখে শেষ থেকে শুরুর দিকে ছাপাও।"],
    explain: "প্রথম ভাগশেষটিই শেষ বিট (LSB)। তাই অ্যারে উল্টো দিক থেকে ছাপতে হয়।",
  }),
  c({
    key: "c-from-binary", level: 3, title: "বাইনারি থেকে দশমিক",
    md: "0 ও 1 দিয়ে লেখা একটি বাইনারি সংখ্যা (সর্বোচ্চ 9 বিট) ইনপুট নিয়ে তার দশমিক মান ছাপাও।",
    read: String.raw`int b;
scanf("%d", &b);`,
    rest: String.raw`int sum = 0, place = 1;
while (b > 0) {
    sum += (b % 10) * place;
    place *= 2;
    b /= 10;
}
printf("%d\n", sum);`,
    tests: [["1010", "10"], ["1", "1"], ["11111111", "255"], ["0", "0"]],
    hints: ["শেষ বিটের স্থানীয় মান 1, তার আগেরটি 2, তারপর 4।", "% 10 দিয়ে শেষ বিট নাও, / 10 দিয়ে বাদ দাও।"],
    explain: "ইনপুট দেখতে দশমিকের মতো, তাই বিট আলাদা করতে 10 দিয়ে ভাগ, আর মান বসাতে 2-এর ঘাত।",
  }),
  c({
    key: "c-sort", level: 3, title: "ছোট থেকে বড় সাজানো",
    md: "প্রথমে n (n ≤ 50), তারপর n টি পূর্ণসংখ্যা ইনপুট নিয়ে ছোট থেকে বড় ক্রমে এক লাইনে ছাপাও।",
    read: String.raw`int n, i, j, a[50];
scanf("%d", &n);
for (i = 0; i < n; i++)
    scanf("%d", &a[i]);`,
    rest: String.raw`for (i = 0; i < n - 1; i++)
    for (j = 0; j < n - 1 - i; j++)
        if (a[j] > a[j + 1]) {
            int t = a[j];
            a[j] = a[j + 1];
            a[j + 1] = t;
        }
for (i = 0; i < n; i++)
    printf("%d ", a[i]);`,
    tests: [["5\n5 2 9 1 7", "1 2 5 7 9"], ["3\n3 3 1", "1 3 3"], ["4\n-1 -8 0 4", "-8 -1 0 4"]],
    hints: ["পাশাপাশি দুটি মান তুলনা করো। ভুল ক্রমে থাকলে অদলবদল।", "একবার ঘুরলে সবচেয়ে বড়টি শেষে চলে যায়। তাই n − 1 বার ঘুরতে হয়।"],
    explain: "এর নাম bubble sort। j + 1 যেন অ্যারের বাইরে না যায়, তাই শর্ত j < n - 1 - i।",
  }),
  c({
    key: "c-second-largest", level: 3, title: "দ্বিতীয় বৃহত্তম",
    md: "প্রথমে n (2 ≤ n ≤ 50), তারপর n টি আলাদা আলাদা পূর্ণসংখ্যা ইনপুট নিয়ে দ্বিতীয় বৃহত্তম সংখ্যাটি ছাপাও।",
    read: String.raw`int n, i, a[50];
scanf("%d", &n);
for (i = 0; i < n; i++)
    scanf("%d", &a[i]);`,
    rest: String.raw`int big = a[0], next = a[1];
if (next > big) {
    big = a[1];
    next = a[0];
}
for (i = 2; i < n; i++) {
    if (a[i] > big) {
        next = big;
        big = a[i];
    } else if (a[i] > next)
        next = a[i];
}
printf("%d\n", next);`,
    tests: [["5\n4 9 2 7 5", "7"], ["2\n-3 -8", "-8"], ["4\n1 2 3 4", "3"]],
    hints: ["দুটি চলক রাখো: সবচেয়ে বড় ও তার পরেরটি।", "নতুন বড় মান এলে আগের বড়টি দ্বিতীয় হয়ে যায়।"],
    explain: "সাজিয়েও করা যায়, তবে এভাবে অ্যারেতে একবার ঘুরলেই হয়।",
  }),
  c({
    key: "c-matrix-add", level: 3, title: "দুই ম্যাট্রিক্সের যোগ",
    md: "দুটি 2 × 2 ম্যাট্রিক্স (আগে প্রথমটির চারটি মান, তারপর দ্বিতীয়টির) ইনপুট নিয়ে যোগফল দুই লাইনে ছাপাও।",
    read: String.raw`int a[2][2], b[2][2], i, j;
for (i = 0; i < 2; i++)
    for (j = 0; j < 2; j++)
        scanf("%d", &a[i][j]);
for (i = 0; i < 2; i++)
    for (j = 0; j < 2; j++)
        scanf("%d", &b[i][j]);`,
    rest: String.raw`for (i = 0; i < 2; i++) {
    for (j = 0; j < 2; j++)
        printf("%d ", a[i][j] + b[i][j]);
    printf("\n");
}`,
    tests: [["1 2 3 4\n5 6 7 8", "6 8\n10 12"], ["0 0 0 0\n1 0 0 1", "1 0\n0 1"]],
    hints: ["একই সারি ও কলামের মান দুটি যোগ হয়।", "এক সারি শেষ হলে তবেই নতুন লাইন।"],
    explain: "a[i][j]-এর i সারি, j কলাম। দ্বিমাত্রিক অ্যারেতে সব কাজই দুটি লুপে হয়।",
  }),
];
