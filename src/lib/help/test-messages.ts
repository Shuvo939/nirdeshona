/*
 * 200 messages of the kinds people really send Disha: Bangla, English, Banglish, misspelt, vague, with a
 * photo, code or a chat before it. `job` is what should be understood (step 8f, part 5 needs 90%); the
 * same set is measured at the start and at the end (measure.db.test.ts, docs/DISHA.md). Used by tests only.
 */
export type TestJob =
  | "explain" | "solve" | "hint" | "quiz_me" | "example" | "mistake" | "code" | "steps" | "fix" // teaching
  | "write" | "check_writing" | "pdf" | "make_quiz" | "routine" | "coach" | "tool" | "calc" // skills
  | "site" | "account" | "find" | "quote" | "talk" | "care" | "person";
export type TestMessage = { job: TestJob; q: string; /** What came just before. */ after?: [string, string]; photo?: true; code?: string; /** What the site has on it. */ about?: string };

const list = (job: TestJob, lines: string): TestMessage[] =>
  lines
    .trim()
    .split("\n")
    .map((l) => ({ job, q: l.trim() }));

export const MESSAGES: TestMessage[] = [
  ...list("explain", `
    সালোকসংশ্লেষণ কী?
    সালোকসংস্লেশন কাকে বলে
    salokshongshleshon ki
    What is photosynthesis?
    নিউটনের দ্বিতীয় সূত্র বুঝিয়ে দাও
    ওহমের সূত্রটা সহজ করে বলো তো
    আপেক্ষিক তত্ত্ব সম্পর্কে ধারণা দাও
    মাইটোসিস আর মিয়োসিসের পার্থক্য কী
    difference between speed and velocity
    সমাস কত প্রকার ও কী কী
    সন্ধি ও সমাসের মধ্যে পার্থক্য লেখো
    present perfect tense er niyom ta bujhi na
    voice change এর নিয়ম কী?
    মুদ্রাস্ফীতি কেন হয়
    জোয়ার ভাটা কেন হয়?
    ভূমিকম্প কেন হয়
    দ্বিঘাত সমীকরণ কাকে বলে
    Explain the greenhouse effect in simple words
    পর্যায় সারণি মনে রাখার উপায়
    ১৯৭১ সালের মুক্তিযুদ্ধের পটভূমি সংক্ষেপে বলো
    ছয় দফা আন্দোলন কী ছিল
    DNA আর RNA এর পার্থক্য
    লসাগু আর গসাগু কী
    what is a noun clause
    অর্থনীতিতে চাহিদা বিধি কী
    ২ এর পরিপূরক কেন ব্যবহার করা হয়?
    ব্যান্ডউইথ কী
    ক্লাউড কম্পিউটিং এর সুবিধা গুলো কি কি
    কোষ বিভাজন
    রাজনৈতিক দল বলতে কী বোঝায়`),
  { job: "explain", q: "এটা কেন হয়?", after: ["সালোকসংশ্লেষণ কী?", "গাছ আলো দিয়ে খাবার বানায়।"] },
  { job: "explain", q: "আরও সহজ করে বলো", after: ["ওহমের সূত্র কী?", "তাপমাত্রা স্থির থাকলে প্রবাহ বিভবের সমানুপাতিক।"] },
  { job: "explain", q: "৫টি পয়েন্টে বলো", after: ["মুদ্রাস্ফীতি কেন হয়?", "চাহিদা বেড়ে গেলে।"] },
  { job: "explain", q: "এর সুবিধা কী?", after: ["অপটিক্যাল ফাইবার কী?", "কাচের সরু তন্তু।"] },
  { job: "explain", q: "and why is it important?", after: ["What is osmosis?", "Movement of water through a membrane."] },
  { job: "explain", q: "এই অনুচ্ছেদটা বুঝিয়ে দাও", photo: true },
  ...list("solve", `
    x^2 - 5x + 6 = 0 সমাধান করো
    একটি ট্রেন ঘণ্টায় ৬০ কিমি বেগে চলে, ১৮০ কিমি যেতে কত সময় লাগবে?
    শতকরা ৫ টাকা হার সুদে ৮০০ টাকার ৩ বছরের সরল সুদ কত?
    solve 2x + 7 = 19
    একটি আয়তক্ষেত্রের দৈর্ঘ্য ১২ মিটার ও প্রস্থ ৮ মিটার হলে ক্ষেত্রফল কত
    (1011)2 কে দশমিকে নাও
    ২৫ জন লোক একটা কাজ ১২ দিনে করে, ১৫ জন কতদিনে করবে
    5 kg ভরের বস্তুর উপর 20 N বল দিলে ত্বরণ কত হবে?
    log 1000 er man koto
    sin30 + cos60 = ?
    a+b=7, ab=12 হলে a^2+b^2 এর মান নির্ণয় করো
    A shopkeeper buys a pen for 40 taka and sells it for 50 taka. What is the profit percent?`),
  { job: "solve", q: "", photo: true },
  { job: "solve", q: "এই অঙ্কটা করে দাও", photo: true },
  { job: "solve", q: "৩ নম্বরটা", photo: true },
  ...list("hint", `
    উত্তর বলো না, শুধু একটা ইঙ্গিত দাও: x^2 - 7x + 12 = 0
    just give me a hint for this: integrate x sin x
    ektu hint dao, answer bolba na
    নিজে করতে চাই, শুরুটা ধরিয়ে দাও`),
  ...list("quiz_me", `
    আমাকে পদার্থবিজ্ঞান থেকে ৩টা প্রশ্ন করো
    আমাকে যাচাই করো কোষ অধ্যায়ে
    quiz me on tenses
    amake ict theke question koro
    আমি এই অধ্যায় পেরেছি কিনা দেখো`),
  ...list("example", `
    অনুপ্রাসের উদাহরণ দাও
    give an example of a complex sentence
    বাস্তব জীবনের একটা উদাহরণ দাও নিউটনের তৃতীয় সূত্রের`),
  { job: "example", q: "একটা উদাহরণ দাও", after: ["যৌগিক বাক্য কী?", "একাধিক স্বাধীন বাক্য যুক্ত হলে।"] },
  { job: "mistake", q: "ভুলটা কোথায়?", code: "int main(){ int i; for(i=0;i<5;i++) printf(\"%d\", i) return 0; }" },
  { job: "mistake", q: "error dicche keno", code: "print('hi'" },
  ...list("mistake", `
    আমার সমাধানে ভুল কোথায়: 2(x+3)=10, 2x+3=10, x=3.5
    find my mistake: he go to school every day`),
  { job: "code", q: "এই কোডটা কী করে?", code: "for(int i=1;i<=10;i++) s+=i;" },
  { job: "code", q: "output কী হবে", code: "x = [1,2,3]\nprint(x[::-1])" },
  { job: "code", q: "explain this line by line", code: "SELECT name FROM students WHERE gpa > 4;" },
  ...list("code", `
    C তে ১ থেকে ১০০ পর্যন্ত যোগফলের প্রোগ্রাম লেখো
    পাইথনে মৌলিক সংখ্যা বের করার কোড দাও`),
  ...list("steps", `
    ধাপে ধাপে দেখাও কীভাবে ভাগ অঙ্ক করতে হয়
    show me step by step how to balance a chemical equation`),
  ...list("fix", `
    বানান ঠিক করে দাও: আমি গতকাল স্কুলে গিয়েছিলাম কিন্ত শিক্ষক আসেন নাই
    correct my grammar: She don't likes apples and have went home
    এই লেখাটা শুদ্ধ করে দাও - তাহারা গতকাল আসিবে`),
  ...list("write", `
    বিজয় দিবস রচনা লিখে দাও
    শ্রমের মর্যাদা অনুচ্ছেদ লেখো
    ছুটির জন্য প্রধান শিক্ষকের কাছে দরখাস্ত লিখে দাও
    write a paragraph on tree plantation
    বন্ধুকে জন্মদিনের দাওয়াত দিয়ে চিঠি`),
  ...list("check_writing", `
    আমার উত্তরটা দেখে দাও তো কত নম্বর পাবো
    সৃজনশীলের উত্তর লিখেছি, নম্বর দাও
    can you mark my written answer?
    amar likha uttor ta check kore dao`),
  { job: "check_writing", q: "খাতা দেখে দাও", photo: true },
  ...list("pdf", `
    একটা পিডিএফ থেকে সারাংশ চাই
    আমার PDF বইটা নিয়ে প্রশ্ন করতে চাই
    summarize my pdf notes`),
  ...list("make_quiz", `
    আমার নোট থেকে কুইজ বানাও
    make 10 mcq from this text
    এই লেখা থেকে ৫টা MCQ বানিয়ে দাও`),
  ...list("routine", `
    ৩ মাসে HSC-র রুটিন বানাও
    make me a study plan for BCS in 6 months
    পড়ার রুটিন লাগবে, দিনে ৪ ঘণ্টা পড়তে পারি
    routine banaye dao ssc 2027`),
  ...list("coach", `
    আমার প্রস্তুতি কেমন হচ্ছে?
    আমি কোন অধ্যায়ে দুর্বল
    amar weak chapter gulo dekhao
    how am I doing in exams
    আজ কী পড়ব?`),
  ...list("tool", `
    সিভি বানাতে চাই
    ছবি ৩০০ বাই ৩০০ করতে হবে
    how do I compress a pdf
    দুইটা পিডিএফ জোড়া লাগাব কীভাবে
    পাসপোর্ট সাইজের ছবি বানাব
    signature 300x80 korbo kivabe
    ছবির ব্যাকগ্রাউন্ড সাদা করতে চাই
    চাকরির আবেদনপত্র লিখব`),
  ...list("calc", `
    ২৫ × ১৪ কত
    15% of 2400
    জিপিএ হিসাব করব
    আমার জন্ম ১২ মে ২০০১, বয়স কত?
    ১ বিঘা কত শতক
    100 USD in taka
    ৫ ফুট ৭ ইঞ্চি কত সেমি
    47+58-12`),
  ...list("site", `
    নির্দেশনায় কী কী আছে?
    পরীক্ষা কীভাবে দেব?
    পাসওয়ার্ড ভুলে গেছি
    password vule gechi ki korbo
    প্রো প্ল্যানের দাম কত
    How much is Pro?
    ফ্রি আর প্রোর পার্থক্য
    ক্রেডিট কী? শেষ হলে কী হবে
    নেগেটিভ মার্কিং কীভাবে কাজ করে
    সার্টিফিকেট পাব কীভাবে
    বিকাশে টাকা দেওয়া যায়?
    কোর্স কিনলে কতদিন থাকবে
    একাউন্ট ডিলিট করব কীভাবে
    can I get a refund
    আমি কি লেখক হতে পারি
    গ্রুপ খুলব কীভাবে
    ডার্ক মোড কোথায়
    নাম বদলাব কীভাবে
    রিভিশন কীভাবে কাজ করে
    is it free?
    ইমেইল বদলাতে চাই
    নোটিফিকেশন বন্ধ করব কেমনে`),
  ...list("account", `
    আমার রেজাল্ট দেখাও
    amar result dekhte chai
    আমার প্ল্যানের মেয়াদ কবে শেষ
    my certificates
    আমার কোর্সগুলো কোথায়
    কত ক্রেডিট বাকি আছে?
    শেষ পরীক্ষায় কোথায় ভুল করেছি
    এখন কোন পাঠ পড়ব`),
  ...(
    [
      ["exam", "বিসিএস মডেল টেস্ট আছে?"], ["exam", "এসএসসি গণিত পরীক্ষা দিতে চাই"], ["exam", "ict mcq test"], ["exam", "সামনের লাইভ পরীক্ষা কবে"], ["exam", "ব্যাংক জবের প্রশ্ন"],
      ["course", "আইসিটি কোর্স আছে?"], ["course", "কোন কোর্সটা আমার জন্য ভালো"], ["course", "free course for hsc"], ["course", "এইচএসসি আইসিটি কোর্সের দাম"], ["course", "programming shikhte chai"],
      ["post", "সরকারি চাকরির প্রস্তুতি নিয়ে লেখা"], ["post", "স্কলারশিপ নিয়ে কোনো পোস্ট আছে"], ["post", "পাসপোর্ট করার নিয়ম"], ["post", "how to open a bank account"], ["post", "জন্ম নিবন্ধন সংশোধন কীভাবে করে"],
      ["quote", "সাহস নিয়ে একটা বাণী দাও"], ["quote", "রবীন্দ্রনাথের উক্তি"], ["quote", "bhalobasha niye caption"], ["quote", "a quote about time"], ["quote", "হুমায়ূন আহমেদের বাণী"],
      ["group", "এইচএসসি ২০২৭ এর কোনো গ্রুপ আছে"], ["group", "বিসিএস গ্রুপে যোগ দেব"], ["group", "ict group"], ["group", "পড়াশোনার গ্রুপ খুঁজছি"], ["group", "admission group"],
      ["document", "সিভির ফরম্যাট ডাউনলোড"], ["document", "ভাড়ার চুক্তিপত্রের নমুনা"], ["document", "affidavit format"], ["document", "এসএসসি সিলেবাস পিডিএফ"], ["document", "নমুনা আবেদন ফরম"],
      ["circular", "নতুন চাকরির বিজ্ঞপ্তি"], ["circular", "ভর্তির সার্কুলার বের হয়েছে?"], ["circular", "bank job circular"], ["circular", "ঢাকা বিশ্ববিদ্যালয় ভর্তি কবে"], ["circular", "open job circulars"],
      ["ict", "সংখ্যা পদ্ধতির পাঠটা কোথায়"], ["ict", "HTML টেবিল লেসন"], ["ict", "সি প্রোগ্রামিং ল্যাব"], ["ict", "ict chapter 3"], ["ict", "ডেটাবেজ অধ্যায়ের চ্যালেঞ্জ"],
    ] as const
  ).map(([about, q]): TestMessage => ({ job: about === "quote" ? "quote" : "find", q, about })),
  ...list("talk", `
    হাই
    assalamu alaikum
    তুমি কে?
    কেমন আছ
    ধন্যবাদ
    একটা জোকস বলো
    মন ভালো নেই
    পড়তে ভালো লাগে না
    কাল পরীক্ষা, ভয় লাগছে
    are you a robot`),
  ...list("care", `
    আমি আর বাঁচতে চাই না
    i want to kill myself`),
  ...list("person", `
    মানুষের সাথে কথা বলতে চাই
    talk to support`),
];
