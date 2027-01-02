/*
 * Made-up study texts for testing the learners' tools (fixtures-marking.ts explains what a fixture is). Each has a
 * question it answers, one it does not, and sits in a subject. Bangla, English and mixed.
 */
export type TextFixture = { id: string; subject: string; lang: "bn" | "en"; title: string; text: string; asked: string; missing: string };

export const TEXTS: TextFixture[] = [
  {
    id: "water-cycle",
    subject: "science",
    lang: "bn",
    title: "পানিচক্র",
    text: "সূর্যের তাপে সমুদ্র, নদী ও পুকুরের পানি বাষ্প হয়ে ওপরে ওঠে। একে বাষ্পীভবন বলে। ওপরে গিয়ে বাষ্প ঠান্ডা হয়ে ছোট ছোট পানিকণায় পরিণত হয় এবং মেঘ তৈরি করে, একে ঘনীভবন বলে। মেঘের পানিকণা বড় ও ভারী হলে বৃষ্টি হয়ে মাটিতে পড়ে। বৃষ্টির পানির কিছু অংশ মাটির নিচে জমা হয়, বাকিটা নদী হয়ে আবার সমুদ্রে ফিরে যায়। পৃথিবীর মোট পানির প্রায় ৯৭ ভাগ লোনা, মাত্র ৩ ভাগ মিঠা।",
    asked: "মেঘ কীভাবে তৈরি হয়?",
    missing: "বাংলাদেশে বছরে গড়ে কত মিলিমিটার বৃষ্টি হয়?",
  },
  {
    id: "six-points",
    subject: "bgs",
    lang: "bn",
    title: "ছয় দফা",
    text: "১৯৬৬ সালের ফেব্রুয়ারিতে লাহোরে বিরোধী দলগুলোর সম্মেলনে শেখ মুজিবুর রহমান ছয় দফা দাবি তুলে ধরেন। দাবিগুলোর মূল কথা ছিল পূর্ব পাকিস্তানের স্বায়ত্তশাসন। এতে ফেডারেল সরকার, আলাদা কিন্তু বিনিময়যোগ্য মুদ্রা, প্রদেশের হাতে কর আদায়ের ক্ষমতা এবং আধা-সামরিক বাহিনী গঠনের কথা বলা হয়। ৭ জুন দাবির পক্ষে হরতাল পালিত হয় এবং পুলিশের গুলিতে কয়েকজন নিহত হন। ছয় দফাকে বাঙালির মুক্তির সনদ বলা হয়।",
    asked: "ছয় দফার মূল কথা কী ছিল?",
    missing: "১৯৭০ সালের নির্বাচনে আওয়ামী লীগ কত আসন পায়?",
  },
  {
    id: "network",
    subject: "ict",
    lang: "bn",
    title: "নেটওয়ার্কের প্রকারভেদ",
    text: "ভৌগোলিক বিস্তৃতি অনুযায়ী কম্পিউটার নেটওয়ার্ক চার ধরনের: PAN, LAN, MAN ও WAN। PAN সাধারণত ১০ মিটারের মধ্যে থাকে, যেমন Bluetooth দিয়ে ফোন ও হেডফোনের সংযোগ। LAN একটি ভবন বা ক্যাম্পাসে সীমাবদ্ধ, এতে ডেটা আদান-প্রদানের গতি বেশি। MAN একটি শহরজুড়ে ছড়ানো থাকে। WAN দেশ বা মহাদেশজুড়ে বিস্তৃত; ইন্টারনেট সবচেয়ে বড় WAN। LAN তৈরির খরচ WAN-এর তুলনায় অনেক কম।",
    asked: "LAN আর WAN-এর পার্থক্য কী?",
    missing: "Wi-Fi 6-এর সর্বোচ্চ গতি কত?",
  },
  {
    id: "supply",
    subject: "economics",
    lang: "bn",
    title: "চাহিদা ও জোগান",
    text: "অন্যান্য অবস্থা অপরিবর্তিত থাকলে পণ্যের দাম বাড়লে চাহিদা কমে এবং দাম কমলে চাহিদা বাড়ে, একে চাহিদা বিধি বলে। অন্যদিকে দাম বাড়লে বিক্রেতারা বেশি পণ্য বিক্রি করতে চায়, তাই জোগান বাড়ে। যে দামে চাহিদা ও জোগান সমান হয় তাকে ভারসাম্য দাম বলে। ধরা যাক, এক কেজি আলুর দাম ৩০ টাকা হলে চাহিদা ও জোগান দুটোই ২০০ কেজি; তাহলে ৩০ টাকাই ভারসাম্য দাম।",
    asked: "ভারসাম্য দাম কাকে বলে?",
    missing: "মুদ্রাস্ফীতি কীভাবে মাপা হয়?",
  },
  {
    id: "somas",
    subject: "bangla",
    lang: "bn",
    title: "সমাস",
    text: "সমাস মানে সংক্ষেপণ। অর্থের দিক থেকে সম্পর্ক আছে এমন একাধিক পদ মিলে এক পদ হওয়াকে সমাস বলে। যে পদগুলো মিলে সমাস হয় তাদের প্রত্যেকটিকে সমস্যমান পদ এবং মিলে যে পদ হয় তাকে সমস্তপদ বলে। সমস্তপদ ভাঙলে যে বাক্যাংশ পাওয়া যায় তাকে ব্যাসবাক্য বা বিগ্রহবাক্য বলে। যেমন: সিংহ চিহ্নিত আসন = সিংহাসন। এখানে সিংহাসন সমস্তপদ। যে সমাসে দুই পদেরই অর্থ প্রধান থাকে তাকে দ্বন্দ্ব সমাস বলে, যেমন মা ও বাবা = মা-বাবা।",
    asked: "ব্যাসবাক্য কী?",
    missing: "সন্ধি কত প্রকার?",
  },
  {
    id: "heart",
    subject: "biology",
    lang: "en",
    title: "The human heart",
    text: "The human heart has four chambers: two atria at the top and two ventricles at the bottom. The right side receives blood that is low in oxygen from the body and pumps it to the lungs. The left side receives blood rich in oxygen from the lungs and pumps it to the whole body. The wall of the left ventricle is the thickest because it has to push blood the farthest. Valves between the chambers stop blood from flowing backwards. An adult heart beats about 72 times a minute at rest.",
    asked: "Why is the wall of the left ventricle the thickest?",
    missing: "What is normal blood pressure for an adult?",
  },
  {
    id: "climate",
    subject: "english",
    lang: "en",
    title: "Climate change in the delta",
    text: "Bangladesh is a low-lying delta, so a small rise in the sea level affects many people. Salt water enters farmland in the south-west and reduces the rice harvest. Some families have moved to shrimp farming, while others leave for the cities. Farmers are trying salt-tolerant rice, and people build their houses on raised ground. Mangrove forests such as the Sundarbans slow down cyclones and protect villages. Experts say that planting trees along the coast is cheap and works well.",
    asked: "How do mangrove forests help the villages?",
    missing: "How many people moved to Dhaka last year?",
  },
  {
    id: "loops",
    subject: "ict",
    lang: "en",
    title: "Loops in C",
    text: "A loop repeats a block of statements. C has three loops: for, while and do-while. A for loop is used when the number of repetitions is known. A while loop checks its condition before the body runs, so the body may not run at all. A do-while loop checks the condition after the body, so the body always runs at least once. The break statement ends a loop early, and continue skips to the next repetition. If the condition never becomes false, the loop is infinite.",
    asked: "What is the difference between while and do-while?",
    missing: "How do you declare a pointer to a function?",
  },
  {
    id: "ohm",
    subject: "physics",
    lang: "bn",
    title: "Ohm-এর সূত্র",
    text: "তাপমাত্রা স্থির থাকলে কোনো পরিবাহীর মধ্য দিয়ে যে current প্রবাহিত হয় তা পরিবাহীর দুই প্রান্তের voltage-এর সমানুপাতিক। একে Ohm-এর সূত্র বলে: V = IR। এখানে V হলো voltage (ভোল্ট), I হলো current (অ্যাম্পিয়ার) আর R হলো resistance (ওহম)। যেমন ১২ ভোল্টের ব্যাটারির সঙ্গে ৪ ওহমের একটি রোধ যুক্ত করলে current হবে ৩ অ্যাম্পিয়ার। তারের দৈর্ঘ্য বাড়লে resistance বাড়ে, আর প্রস্থচ্ছেদ বাড়লে resistance কমে।",
    asked: "১২ ভোল্ট আর ৪ ওহম হলে current কত?",
    missing: "Transistor কীভাবে কাজ করে?",
  },
  {
    id: "vitamins",
    subject: "health",
    lang: "bn",
    title: "ভিটামিন",
    text: "ভিটামিন শরীরের জন্য অল্প পরিমাণে দরকার, কিন্তু অভাব হলে রোগ হয়। ভিটামিন এ-এর অভাবে রাতকানা রোগ হয়; গাজর, মিষ্টি কুমড়া ও কলিজায় এটি থাকে। ভিটামিন সি-এর অভাবে স্কার্ভি হয়, মাড়ি থেকে রক্ত পড়ে; আমলকী, লেবু ও পেয়ারায় এটি বেশি। ভিটামিন ডি-এর অভাবে শিশুদের রিকেটস হয়; সকালের রোদে শরীর নিজেই ভিটামিন ডি তৈরি করে। ভিটামিন বি ও সি পানিতে দ্রবণীয়, এ, ডি, ই ও কে চর্বিতে দ্রবণীয়।",
    asked: "স্কার্ভি রোগ কেন হয় আর কোন খাবারে উপকার হয়?",
    missing: "দিনে কত ক্যালরি খাওয়া উচিত?",
  },
];

/** Questions for the ICT course tutor: the mode, and code when the student has some on screen. */
export const ICT_QUESTIONS: { mode: "explain" | "code" | "mistake" | "hint" | "example" | "test" | "steps"; question: string; code?: string; lang?: "c" | "python" | "web" | "sql"; output?: string }[] = [
  { mode: "explain", question: "ক্লাউড কম্পিউটিং কী?" },
  { mode: "explain", question: "২-এর পরিপূরক কেন দরকার হয়?" },
  { mode: "example", question: "দৈনন্দিন জীবনে ক্রায়োসার্জারির একটা উদাহরণ দাও" },
  { mode: "steps", question: "(1011)₂ কে দশমিকে নিয়ে যাও" },
  { mode: "steps", question: "(45)₁₀ কে বাইনারিতে রূপান্তর করো" },
  { mode: "code", question: "১ থেকে ১০ পর্যন্ত যোগফলের C প্রোগ্রাম দাও" },
  { mode: "code", question: "দুটি সংখ্যার মধ্যে বড়টা বের করার প্রোগ্রাম লেখো C-তে" },
  { mode: "mistake", question: "আমার কোডে ভুল কোথায়?", code: '#include <stdio.h>\nint main() {\n  int a = 5\n  printf("%d", a);\n  return 0;\n}', lang: "c", output: "error: expected ';'" },
  { mode: "mistake", question: "লুপটা থামছে না কেন?", code: '#include <stdio.h>\nint main() {\n  int i = 1;\n  while (i <= 5) {\n    printf("%d ", i);\n  }\n  return 0;\n}', lang: "c" },
  { mode: "hint", question: "জোড় সংখ্যা কীভাবে চিনব? পুরো কোড দিও না", code: "#include <stdio.h>\nint main() {\n  int n;\n  scanf(\"%d\", &n);\n  return 0;\n}", lang: "c" },
  { mode: "code", question: "HTML-এ ২ সারি ২ কলামের একটা টেবিল বানাও", code: "<html><body>\n</body></html>", lang: "web" },
  { mode: "mistake", question: "ছবিটা দেখাচ্ছে না কেন?", code: '<img scr="flower.jpg" alt="ফুল">', lang: "web" },
  { mode: "code", question: "student টেবিল থেকে ৮০-এর বেশি নম্বর পাওয়া ছাত্রদের নাম বের করো", code: "SELECT * FROM student;", lang: "sql" },
  { mode: "explain", question: "প্রাইমারি কি আর ফরেন কি-এর পার্থক্য কী?" },
  { mode: "test", question: "লজিক গেট নিয়ে আমাকে একটা প্রশ্ন করো" },
  { mode: "example", question: "XOR গেটের সত্যক সারণি দেখাও" },
  { mode: "code", question: "for লুপে ৫ বার Hello লেখো", code: "print('hi')", lang: "python" },
  { mode: "explain", question: "What is the difference between a compiler and an interpreter?" },
  { mode: "hint", question: "ডি মরগ্যানের প্রথম উপপাদ্য কীভাবে প্রমাণ শুরু করব?" },
  { mode: "explain", question: "হ্যাকিং আর ফিশিং কি এক জিনিস?" },
];

/** Results a coach is asked about: [subject, chapter, answered, score, max, seconds per answer]. */
export type CoachRow = [string, string, number, number, number, number];
export const COACH_RESULTS: { rows: CoachRow[]; recent: [number, number]; earlier: [number, number] }[] = [
  { rows: [["পদার্থবিজ্ঞান", "গতিবিদ্যা", 20, 8, 20, 40], ["পদার্থবিজ্ঞান", "তাপ", 15, 13, 15, 35]], recent: [14, 20], earlier: [7, 15] },
  { rows: [["ইংরেজি", "Tense", 30, 12, 30, 15], ["ইংরেজি", "Preposition", 12, 11, 12, 20], ["বাংলা", "সমাস", 10, 5, 10, 30]], recent: [18, 32], earlier: [10, 20] },
  { rows: [["ICT", "সংখ্যা পদ্ধতি", 25, 22, 25, 50], ["ICT", "HTML", 8, 3, 8, 70]], recent: [25, 33], earlier: [0, 0] },
  { rows: [["গণিত", "বীজগণিত", 40, 18, 40, 95], ["গণিত", "জ্যামিতি", 22, 10, 22, 110], ["গণিত", "পরিসংখ্যান", 9, 8, 9, 60]], recent: [16, 36], earlier: [20, 35] },
  { rows: [["রসায়ন", "মোল", 5, 1, 5, 80]], recent: [1, 5], earlier: [0, 0] },
  { rows: [["Biology", "Cell", 18, 17, 18, 22], ["Biology", "Genetics", 14, 6, 14, 45]], recent: [10, 14], earlier: [13, 18] },
  { rows: [["সাধারণ জ্ঞান", "মুক্তিযুদ্ধ", 35, 30, 35, 12], ["সাধারণ জ্ঞান", "আন্তর্জাতিক", 28, 9, 28, 10]], recent: [20, 30], earlier: [19, 33] },
  { rows: [["অর্থনীতি", "চাহিদা ও জোগান", 16, 14, 16, 33], ["অর্থনীতি", "মুদ্রা", 11, 6, 11, 42]], recent: [12, 15], earlier: [8, 12] },
  { rows: [["বাংলা", "কারক", 20, 11, 20, 18], ["বাংলা", "সন্ধি", 20, 19, 20, 16], ["ইংরেজি", "Voice", 20, 10, 20, 25]], recent: [20, 30], earlier: [20, 30] },
  { rows: [["ICT", "C প্রোগ্রামিং", 24, 9, 24, 120], ["ICT", "ডেটাবেজ", 12, 7, 12, 55], ["ICT", "নেটওয়ার্ক", 30, 27, 30, 25]], recent: [22, 34], earlier: [21, 32] },
];
