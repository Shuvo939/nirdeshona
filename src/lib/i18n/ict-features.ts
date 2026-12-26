/*
 * What the HSC ICT course can do, told to learners: the "features" tab of the course page and the tour in the
 * course's "more" sheet read the same list. Icons and actions are in components/ict/features.tsx; pictures are
 * real screens of the course (public/images/ict-tour, made by scripts/ict/tour-shots.mts).
 */
export const FEATURE_GROUPS = ["learn", "practice", "hands", "help", "track"] as const;
export type FeatureGroup = (typeof FEATURE_GROUPS)[number];
export type FeatureId =
  | "lesson" | "contents" | "marks" | "search"
  | "check" | "board" | "written" | "tests"
  | "labs" | "code" | "challenges"
  | "tutor" | "qa" | "notes" | "news"
  | "study" | "progress" | "goal" | "settings" | "certificate";
export type Feature = { id: FeatureId; group: FeatureGroup; /** Has a screen picture. */ shot?: boolean; title: string; text: string; how: string };

const bn: Feature[] = [
  { id: "lesson", group: "learn", shot: true, title: "ধাপে ধাপে পাঠ", text: "প্রতিটি পাঠে সংজ্ঞা, সহজ ব্যাখ্যা, ছবি, উদাহরণ, মনে রাখার কৌশল আর সাধারণ ভুল এক জায়গায়।", how: "নিচের “পরের” বোতামে একটার পর একটা পাঠ খোলে। অধ্যায় শেষে যাচাই, তারপর পরের অধ্যায়।" },
  { id: "contents", group: "learn", title: "পাঠ্যক্রম", text: "ছয় অধ্যায়ের সব পাঠ, অধ্যায়ের পাতা আর যাচাই এক তালিকায়। শেষ করা পাঠে টিক থাকে।", how: "ওপরে বাঁ দিকের তালিকা চিহ্নে চাপ দাও।" },
  { id: "marks", group: "learn", title: "বুকমার্ক", text: "যে পাঠ আবার লাগবে, সেটা রেখে দাও “গুরুত্বপূর্ণ”, “কঠিন” বা “আবার পড়ব” লেবেলে।", how: "পাঠের শিরোনামের নিচে বুকমার্ক চিহ্নে চাপ দাও। সব পাবে আরও → বুকমার্ক থেকে।" },
  { id: "search", group: "learn", title: "খোঁজো", text: "পাঠ, সংজ্ঞা, ল্যাব আর চ্যালেঞ্জ একসঙ্গে খোঁজো, বাংলা বা ইংরেজি যেকোনো শব্দে।", how: "ফোনে নিচের বারে, কম্পিউটারে ওপরের বারে আছে।" },

  { id: "check", group: "practice", shot: true, title: "পাঠের যাচাই", text: "প্রতি পাঠের শেষে MCQ, শূন্যস্থান, মিলকরণ, সাজানোর মতো নানা ধরনের প্রশ্ন। উত্তর দিলেই ব্যাখ্যা।", how: "পাঠের শেষে নামলেই পাবে। আগের চেষ্টার ফলও সেখানে থাকে।" },
  { id: "board", group: "practice", title: "আসল বোর্ড প্রশ্ন", text: "বিগত সালের বোর্ড MCQ, বোর্ডের নাম আর সালসহ, যে পাঠ থেকে এসেছে সেই পাঠেই।", how: "পাঠের শেষে “বোর্ড প্রশ্ন” ট্যাবে, আর পরীক্ষা পাতার বোর্ড ট্যাবে।" },
  { id: "written", group: "practice", title: "সৃজনশীল ও লিখিত উত্তর", text: "উদ্দীপকসহ সৃজনশীল প্রশ্ন আর জ্ঞানমূলক, অনুধাবনমূলক প্রশ্নের আদর্শ উত্তর।", how: "অধ্যায়ের পাতায় “সৃজনশীল” আর “সংক্ষিপ্ত” ট্যাব খোলো।" },
  { id: "tests", group: "practice", shot: true, title: "অধ্যায় ও মডেল টেস্ট", text: "বোর্ডের MCQ অংশের মতো ২৫ প্রশ্ন, ২৫ মিনিট। আগের ভুলগুলো বা একদম নতুন প্রশ্ন দিয়েও পরীক্ষা দেওয়া যায়।", how: "ওপরের A+ চিহ্ন থেকে পরীক্ষা পাতায় যাও।" },

  { id: "labs", group: "hands", shot: true, title: "ভার্চুয়াল ল্যাব", text: "লজিক সার্কিট বানাও, সংখ্যা রূপান্তর দেখো, নেটওয়ার্ক সাজাও, IP আর ডেটাবেজ নিয়ে পরীক্ষা করো।", how: "নিচের বারের “ল্যাব” থেকে, বা পাঠের ভেতরের বোতাম থেকে।" },
  { id: "code", group: "hands", shot: true, title: "কোড প্লেগ্রাউন্ড", text: "C, Python, SQL আর HTML ব্রাউজারেই লেখো আর চালাও। কিছু ইনস্টল করতে হয় না।", how: "নিচের বারের “প্লেগ্রাউন্ড” খোলো। লগইন করলে প্রজেক্ট জমা থাকে।" },
  { id: "challenges", group: "hands", title: "কোডিং চ্যালেঞ্জ", text: "ছোট ছোট সমস্যা নিজে কোড লিখে সমাধান করো। কোড ঠিক হয়েছে কি না সঙ্গে সঙ্গে মিলিয়ে দেখায়।", how: "নিচের বারের “চ্যালেঞ্জ” খোলো।" },

  { id: "tutor", group: "help", shot: true, title: "AI শিক্ষক", text: "দিশা, নির্দেশনার AI টিউটর। না বুঝলে লেখো বা ছবি দাও। সহজ করে বোঝায়, ইঙ্গিত দেয়, কোডের ভুল ধরে, ধাপে ধাপে দেখায়।", how: "পাঠের নিচের বারের “AI শিক্ষক”। আগের কথোপকথনও থাকে। চাইলে বাবল হিসেবেও রাখা যায়।" },
  { id: "qa", group: "help", shot: true, title: "প্রশ্নোত্তর", text: "এই পাঠ বা পুরো কোর্স নিয়ে প্রশ্ন করো, অন্যদের প্রশ্ন আর উত্তর পড়ো।", how: "নিচের বারের “প্রশ্নোত্তর”। পুরো কোর্সের প্রশ্ন দেখতে ওপরের ট্যাব বদলাও।" },
  { id: "notes", group: "help", shot: true, title: "নোট", text: "পাঠের বা পুরো কোর্সের জন্য নোট লেখো, রং দাও, পিন করো। শুধু তুমিই দেখতে পাও।", how: "ওপরের নোট চিহ্নে চাপ দাও।" },
  { id: "news", group: "help", title: "ঘোষণা", text: "নতুন পাঠ, পরীক্ষা বা সংশোধনের খবর। না পড়া থাকলে চিহ্নে লাল বিন্দু দেখাবে।", how: "আরও → ঘোষণা।" },

  { id: "study", group: "track", shot: true, title: "রিভিশন", text: "পুরো কোর্সের সংজ্ঞা, ফ্ল্যাশকার্ড, সূত্র আর সারাংশ আলাদা করে সাজানো। পরীক্ষার আগের রাতের জন্য।", how: "আরও → রিভিশন।" },
  { id: "progress", group: "track", title: "অগ্রগতি", text: "কত পাঠ শেষ, যাচাইয়ে কত ঠিক, কোন পাঠ আবার দেখা দরকার, সব হিসাব।", how: "ওপরের বৃত্তে মোট অগ্রগতি থাকে। বিস্তারিত আরও → আমার অগ্রগতি।" },
  { id: "goal", group: "track", title: "পরীক্ষার তারিখ ও লক্ষ্য", text: "পরীক্ষার তারিখ দিলে কত দিন বাকি আর দিনে কয়টি পাঠ পড়তে হবে, হিসাব করে দেখায়।", how: "আরও → সেটিংস → পড়ার লক্ষ্য।" },
  { id: "settings", group: "track", title: "নিজের মতো সেটিংস", text: "লেখার আকার, লাইনের ফাঁক, ডার্ক থিম, উষ্ণ কাগজ রং, আর শুধু মূল কথা দেখার রিভিশন মোড।", how: "আরও → সেটিংস।" },
  { id: "certificate", group: "track", title: "সার্টিফিকেট", text: "সব পাঠ শেষ করলে নিজের নামে সার্টিফিকেট, যা লিংক বা QR কোড দিয়ে যাচাই করা যায়।", how: "শেষ পাঠ শেষ হলেই নিজে থেকে তৈরি হয়।" },
];

const enText: Record<FeatureId, [title: string, text: string, how: string]> = {
  lesson: ["Step-by-step lessons", "Definitions, plain explanations, pictures, examples, memory tricks and common mistakes in one place.", "“Next” at the bottom opens one lesson after another; each chapter ends with a check, then the next chapter begins."],
  contents: ["Contents", "Every lesson, chapter page and chapter check in one list, with ticks on what you finished.", "Tap the list icon at the top left."],
  marks: ["Bookmarks", "Keep a lesson as “Important”, “Hard” or “Read again”.", "Tap the bookmark under the lesson's title. Find them all in More → Bookmarks."],
  search: ["Search", "Find lessons, definitions, labs and challenges together, in Bangla or English.", "In the bottom bar on phones, the top bar on computers."],
  check: ["Lesson checks", "MCQs, blanks, matching, ordering and more after every lesson, each explained as soon as you answer.", "At the end of a lesson, with the results of your earlier tries."],
  board: ["Real board questions", "MCQs from past board exams with board and year, in the lesson they belong to.", "In the “Board questions” tab at the end of a lesson, and the Board tab of the tests page."],
  written: ["Creative and written answers", "Creative questions with their stem, and short questions, all with model answers.", "Open “Creative” or “Short” on a chapter's page."],
  tests: ["Chapter and model tests", "25 questions in 25 minutes like the board's MCQ part, or only your past mistakes, or only new questions.", "Tap the A+ icon at the top."],
  labs: ["Virtual labs", "Build logic circuits, convert numbers, lay out networks, try IP addresses and databases.", "“Labs” in the bottom bar, or the buttons inside lessons."],
  code: ["Code playground", "Write and run C, Python, SQL and HTML in the browser, with nothing to install.", "“Playground” in the bottom bar. Sign in to keep projects."],
  challenges: ["Coding challenges", "Small problems to solve with your own code, checked at once.", "“Challenges” in the bottom bar."],
  tutor: ["AI tutor", "Disha, Nirdeshona's AI tutor. Ask or send a photo when you are stuck: it explains, hints, finds mistakes in code and shows the steps.", "“AI tutor” in a lesson's bottom bar. It can stay as a bubble."],
  qa: ["Q&A", "Ask about this lesson or the whole course, and read what others asked.", "“Q&A” in the bottom bar; switch the tab to see the whole course."],
  notes: ["Notes", "Write notes on a lesson or the whole course, colour and pin them. Only you can see them.", "Tap the notes icon at the top."],
  news: ["Announcements", "News of new lessons, tests and corrections. A red dot means unread.", "More → Announcements."],
  study: ["Revision", "Every definition, flashcard, formula and summary of the course, sorted for the night before the exam.", "More → Revision."],
  progress: ["Progress", "Lessons finished, how many answers were right, and what to read again.", "The ring at the top shows the total; More → My progress has the details."],
  goal: ["Exam date and goal", "Set your exam date to see the days left and how many lessons a day you need.", "More → Settings → Study goal."],
  settings: ["Your own settings", "Text size, line spacing, dark theme, warm paper, and a revision mode with only the key points.", "More → Settings."],
  certificate: ["Certificate", "Finish every lesson for a certificate in your name that anyone can verify by link or QR code.", "It is made by itself after the last lesson."],
};

export const ICT_FEATURES = {
  bn: {
    title: "কোর্সে যা যা আছে",
    text: "প্রতিটি ফিচার কী কাজে লাগে আর কোথায় পাবে।",
    tour: "ফিচার ট্যুর",
    groups: { learn: "পড়া", practice: "অনুশীলন ও পরীক্ষা", hands: "হাতে-কলমে", help: "সাহায্য ও নোট", track: "রিভিশন ও অগ্রগতি" } as Record<FeatureGroup, string>,
    where: "কোথায় পাবে",
    open: "খুলে দেখো",
    next: "পরেরটি",
    prev: "আগেরটি",
    done: "ট্যুর শেষ",
    of: "{n}টির মধ্যে {i}",
    all: "সব ফিচার বিস্তারিত দেখুন",
    items: bn,
  },
  en: {
    title: "Everything in the course",
    text: "What each feature is for, and where to find it.",
    tour: "Feature tour",
    groups: { learn: "Reading", practice: "Practice and tests", hands: "Hands-on", help: "Help and notes", track: "Revision and progress" } as Record<FeatureGroup, string>,
    where: "Where it is",
    open: "Open it",
    next: "Next",
    prev: "Back",
    done: "Finish",
    of: "{i} of {n}",
    all: "See every feature in detail",
    items: bn.map((f) => ({ ...f, title: enText[f.id][0], text: enText[f.id][1], how: enText[f.id][2] })),
  },
};
