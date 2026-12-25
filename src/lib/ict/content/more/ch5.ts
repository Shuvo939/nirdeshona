import type { ChapterMore } from "./types";

export const more5: ChapterMore = {
  "language-levels": {
    lead: [
      { t: "figure", fig: "compile-flow" },
      {
        t: "table",
        caption: "প্রোগ্রামিং ভাষার প্রজন্ম",
        rows: [
          ["প্রজন্ম", "ভাষা", "বৈশিষ্ট্য"],
          ["১ম", "মেশিন ভাষা", "শুধু 0 আর 1; কম্পিউটার সরাসরি বোঝে, অনুবাদক লাগে না"],
          ["২য়", "অ্যাসেম্বলি ভাষা", "নেমোনিক (ADD, MOV); অ্যাসেম্বলার লাগে"],
          ["৩য়", "উচ্চস্তরের ভাষা", "C, Java, Python; ইংরেজির কাছাকাছি; কম্পাইলার/ইন্টারপ্রেটার"],
          ["৪র্থ", "অতি উচ্চস্তরের ভাষা", "SQL; কী চাই বললেই হয়"],
          ["৫ম", "স্বাভাবিক ভাষা", "Prolog, LISP; কৃত্রিম বুদ্ধিমত্তায়"],
        ],
      },
    ],
    checks: [
      { kind: "match", q: "অনুবাদকের সঙ্গে কাজ মিলাও", pairs: [["কম্পাইলার", "পুরো প্রোগ্রাম একবারে অনুবাদ"], ["ইন্টারপ্রেটার", "এক লাইন করে অনুবাদ ও চালানো"], ["অ্যাসেম্বলার", "অ্যাসেম্বলি থেকে মেশিন ভাষা"]], why: "তিনটিই অনুবাদক, পদ্ধতি আলাদা।" },
      { kind: "order", q: "প্রজন্ম অনুযায়ী পুরনো থেকে নতুন সাজাও", items: ["মেশিন ভাষা", "অ্যাসেম্বলি ভাষা", "উচ্চস্তরের ভাষা", "অতি উচ্চস্তরের ভাষা"], why: "প্রতিটি প্রজন্ম মানুষের ভাষার আরও কাছাকাছি।" },
      { kind: "tf", q: "মেশিন ভাষায় লেখা প্রোগ্রাম চালাতে কোনো অনুবাদক লাগে না।", a: true, why: "কম্পিউটার সরাসরি 0 আর 1 বোঝে।" },
    ],
  },
  "algorithm-flowchart": {
    lead: [
      {
        t: "cards",
        title: "ফ্লোচার্টের প্রতীক",
        items: [
          { tag: "ডিম্বাকার", title: "শুরু/শেষ (Terminal)", md: "প্রোগ্রামের শুরু ও শেষ" },
          { tag: "সামান্তরিক", title: "ইনপুট/আউটপুট", md: "Read, Print" },
          { tag: "আয়ত", title: "প্রক্রিয়া (Process)", md: "হিসাব, মান বসানো" },
          { tag: "রম্বস", title: "সিদ্ধান্ত (Decision)", md: "হ্যাঁ/না শর্ত" },
          { tag: "তীর", title: "প্রবাহ রেখা", md: "কাজের দিক" },
          { tag: "বৃত্ত", title: "সংযোগ (Connector)", md: "চার্টের অংশ জোড়া" },
        ],
      },
    ],
    checks: [
      { kind: "match", q: "প্রতীকের সঙ্গে কাজ মিলাও", pairs: [["রম্বস", "সিদ্ধান্ত"], ["আয়ত", "প্রক্রিয়া"], ["সামান্তরিক", "ইনপুট/আউটপুট"], ["ডিম্বাকার", "শুরু/শেষ"]], why: "প্রতিটি আকৃতির নির্দিষ্ট অর্থ আছে।" },
      { kind: "order", q: "দুটি সংখ্যার যোগফল বের করার অ্যালগরিদম সাজাও", items: ["শুরু", "A ও B ইনপুট নাও", "S = A + B", "S দেখাও", "শেষ"], why: "ইনপুট → প্রক্রিয়া → আউটপুট।" },
    ],
  },
  "c-basics": {
    lead: [
      { t: "def", term: "ভেরিয়েবল", en: "Variable", md: "মেমোরির একটি নামযুক্ত ঘর, যেখানে মান রাখা যায় আর প্রোগ্রাম চলার সময় সেটি বদলানো যায়।" },
    ],
    checks: [
      { kind: "match", q: "ডেটা টাইপের সঙ্গে ফরম্যাট স্পেসিফায়ার মিলাও", pairs: [["int", "%d"], ["float", "%f"], ["char", "%c"], ["double", "%lf"]], why: "printf/scanf-এ টাইপ অনুযায়ী স্পেসিফায়ার দিতে হয়।" },
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int a = 7, b = 2;\n    printf(\"%d %d\\n\", a / b, a % b);\n    return 0;\n}", a: "3 1", why: "int ভাগে দশমিক কেটে যায়: 7/2 = 3; ভাগশেষ 7%2 = 1।" },
      { kind: "multi", q: "নিচের কোনগুলো বৈধ ভেরিয়েবল নাম?", options: ["total_marks", "2nd", "_count", "float"], a: [0, 2], why: "অঙ্ক দিয়ে শুরু করা যায় না, কীওয়ার্ড (float) নাম হতে পারে না।" },
    ],
  },
  operators: {
    lead: [
      {
        t: "table",
        caption: "অপারেটরের অগ্রাধিকার (ওপরেরটি আগে)",
        rows: [
          ["অগ্রাধিকার", "অপারেটর", "উদাহরণ"],
          ["১", "( )", "(a + b) * c"],
          ["২", "! ++ -- (একক)", "!x, i++"],
          ["৩", "* / %", "a * b % c"],
          ["৪", "+ -", "a + b - c"],
          ["৫", "< <= > >=", "a < b"],
          ["৬", "== !=", "a == b"],
          ["৭", "&&", "a > 0 && b > 0"],
          ["৮", "||", "a == 0 || b == 0"],
          ["৯", "= += -=", "s += i"],
        ],
      },
    ],
    checks: [
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int x = 2 + 3 * 4;\n    printf(\"%d\\n\", x);\n    return 0;\n}", a: "14", why: "* আগে: 3 × 4 = 12, তারপর 2 + 12 = 14।" },
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int i = 5;\n    int j = i++;\n    printf(\"%d %d\\n\", i, j);\n    return 0;\n}", a: "6 5", why: "i++ আগে মান দেয় (j = 5), তারপর i বাড়ে (6)।" },
      { kind: "match", q: "অপারেটরের সঙ্গে ধরন মিলাও", pairs: [["%", "গাণিতিক"], ["==", "তুলনামূলক"], ["&&", "যৌক্তিক"], ["+=", "অ্যাসাইনমেন্ট"]], why: "প্রতিটি অপারেটর একটি নির্দিষ্ট দলের।" },
    ],
  },
  decisions: {
    lead: [
      { t: "reveal", q: "if (x = 5) লিখলে কী হয়? if (x == 5) এর সঙ্গে পার্থক্য কী?", a: "`x = 5` তুলনা করে না, x-এ ৫ বসিয়ে দেয় — মান ৫ (শূন্য নয়) বলে শর্ত সবসময় সত্য হয়। তুলনার জন্য `==` লিখতে হয়।" },
    ],
    checks: [
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int m = 72;\n    if (m >= 80) printf(\"A+\\n\");\n    else if (m >= 70) printf(\"A\\n\");\n    else printf(\"A-\\n\");\n    return 0;\n}", a: "A", why: "72 ≥ 80 মিথ্যা, 72 ≥ 70 সত্য — তাই A।" },
      { kind: "predict", q: "break না থাকলে switch কী করে? আউটপুট বলো", lang: "c", code: "#include <stdio.h>\nint main() {\n    int d = 2;\n    switch (d) {\n        case 1: printf(\"one\\n\");\n        case 2: printf(\"two\\n\");\n        case 3: printf(\"three\\n\");\n    }\n    return 0;\n}", a: "two\nthree", why: "case 2 থেকে শুরু করে break না থাকায় পরের case-ও চলে (fall-through)।" },
      { kind: "tf", q: "switch-এ default অংশ দেওয়া বাধ্যতামূলক।", a: false, why: "default ঐচ্ছিক; কোনো case না মিললে চলে।" },
    ],
  },
  loops: {
    lead: [
      {
        t: "compare",
        left: { title: "while", md: "আগে শর্ত দেখে, তারপর চলে — শর্ত শুরুতেই মিথ্যা হলে একবারও চলে না (entry controlled)।" },
        right: { title: "do-while", md: "আগে একবার চলে, তারপর শর্ত দেখে — কমপক্ষে একবার চলবেই (exit controlled)।" },
      },
    ],
    checks: [
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int s = 0;\n    for (int i = 1; i <= 5; i++) s += i;\n    printf(\"%d\\n\", s);\n    return 0;\n}", a: "15", why: "1 + 2 + 3 + 4 + 5 = 15।" },
      { kind: "predict", q: "লুপটি কতবার চলবে? আউটপুট বলো", lang: "c", code: "#include <stdio.h>\nint main() {\n    int i = 10;\n    do {\n        printf(\"%d\\n\", i);\n        i++;\n    } while (i < 5);\n    return 0;\n}", a: "10", why: "শর্ত মিথ্যা হলেও do-while একবার চলে।" },
      { kind: "number", q: "for (i = 0; i < 20; i += 3) — লুপটি কতবার চলবে?", a: "7", base: 10, why: "i = 0, 3, 6, 9, 12, 15, 18 — ৭ বার।" },
    ],
  },
  arrays: {
    lead: [
      { t: "memory", md: "C-তে অ্যারের সূচক **০ থেকে** শুরু। `int a[5]` এ বৈধ ঘর a[0] থেকে a[4]। স্ট্রিংয়ের শেষে থাকে অদৃশ্য `'\\0'`।" },
    ],
    checks: [
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint main() {\n    int a[5] = {4, 8, 15, 16, 23};\n    printf(\"%d %d\\n\", a[0], a[4]);\n    return 0;\n}", a: "4 23", why: "প্রথম ঘর a[0] = 4, শেষ ঘর a[4] = 23।" },
      { kind: "number", q: "char name[] = \"ICT\"; — অ্যারেটি কত বাইট জায়গা নেয়?", a: "4", base: 10, why: "I, C, T আর শেষে '\\0' — ৪টি অক্ষর।" },
      { kind: "tf", q: "int a[10] অ্যারের শেষ ঘর a[10]।", a: false, why: "সূচক ০ থেকে ৯; a[10] অ্যারের বাইরে।" },
    ],
  },
  functions: {
    lead: [
      {
        t: "flow",
        title: "ফাংশন যেভাবে কাজ করে",
        steps: [
          { title: "ঘোষণা", md: "int sum(int a, int b);" },
          { title: "কল", md: "sum(3, 4) — আর্গুমেন্ট পাঠানো" },
          { title: "কাজ", md: "প্যারামিটার a = 3, b = 4" },
          { title: "return", md: "মান ফেরত: 7" },
        ],
      },
    ],
    checks: [
      { kind: "predict", q: "এই প্রোগ্রাম কী দেখাবে?", lang: "c", code: "#include <stdio.h>\nint sq(int n) {\n    return n * n;\n}\nint main() {\n    printf(\"%d\\n\", sq(3) + sq(4));\n    return 0;\n}", a: "25", why: "9 + 16 = 25।" },
      { kind: "match", q: "ফাংশনের অংশ মিলাও", pairs: [["int", "রিটার্ন টাইপ"], ["sum", "ফাংশনের নাম"], ["(int a, int b)", "প্যারামিটার"], ["return a + b;", "ফলাফল ফেরত"]], why: "int sum(int a, int b) { return a + b; }" },
      { kind: "tf", q: "যে ফাংশন কিছু ফেরত দেয় না, তার রিটার্ন টাইপ void।", a: true, why: "void মানে কোনো মান নেই।" },
    ],
  },
  "python-intro": {
    checks: [
      { kind: "predict", q: "এই Python প্রোগ্রাম কী দেখাবে?", lang: "python", code: "s = 0\nfor i in range(1, 4):\n    s = s + i * i\nprint(s)", a: "14", why: "1 + 4 + 9 = 14; range(1, 4) মানে 1, 2, 3।" },
      { kind: "tf", q: "Python-এ ব্লক বোঝাতে { } এর বদলে ইনডেন্টেশন (ফাঁকা জায়গা) ব্যবহার হয়।", a: true, why: "সঠিক ইনডেন্টেশন না দিলে Python ভুল দেখায়।" },
    ],
  },
};
