import type { Locale } from "@/lib/i18n/config";

/*
 * The site is still being built, and readers are told so: the strip above the header (setting
 * "site.building", on until the owner switches it off) and the page /progress, whose words are here.
 * Change `updated` with the lists: readers who closed the strip then see it once more.
 */
export const PROGRESS_UPDATED = "2027-01-01";

type Row = { title: string; text: string; href?: string };
type Words = {
  title: string;
  intro: string;
  strip: string;
  stripMore: string;
  link: string;
  updated: string;
  ready: string;
  readyItems: Row[];
  now: string;
  nowItems: Row[];
  next: string;
  nextItems: Row[];
  means: string;
  meansItems: string[];
  tell: string;
  tellText: string;
  report: string;
  notices: string;
};

export const progress: Record<Locale, Words> = {
  bn: {
    title: "সাইটের কাজ চলছে",
    intro: "নির্দেশনা এখনো তৈরি হচ্ছে। যা যা তৈরি, এখনই ব্যবহার করা যায়। বাকিগুলো একে একে যোগ হচ্ছে।",
    strip: "সাইটের কাজ চলছে, নতুন জিনিস যোগ হচ্ছে।",
    stripMore: "কী কী হচ্ছে",
    link: "কাজের অগ্রগতি",
    updated: "শেষ আপডেট",
    ready: "এখন ব্যবহার করা যায়",
    readyItems: [
      { title: "পরীক্ষা ও অনুশীলন", text: "মডেল টেস্ট, নিজের কুইজ আর ব্যাখ্যাসহ ফল", href: "/exams" },
      { title: "কোর্স", text: "HSC ICT ও HSC English 2nd Paper", href: "/courses" },
      { title: "টুলস", text: "সিভি, ছবি, PDF, হিসাব ও আরও অনেক কিছু", href: "/tools" },
      { title: "ব্লগ ও গ্রুপ", text: "পড়ুন, লিখুন, আলোচনা করুন", href: "/community" },
    ],
    now: "এখন যা নিয়ে কাজ হচ্ছে",
    nowItems: [
      { title: "English 2nd Paper-এর প্রশ্ন", text: "বোর্ডের ধাঁচে আরও প্রশ্ন, Synonym ও Antonym-এর নতুন অনুশীলন" },
      { title: "HSC English 1st Paper", text: "বইয়ের প্রতিটি পাঠ আর বোর্ডের প্রতিটি প্রশ্ন নিয়ে নতুন কোর্স" },
      { title: "ICT-র লিখিত পরীক্ষা", text: "সৃজনশীল প্রশ্নে পরীক্ষা, নমুনা উত্তরসহ" },
      { title: "কোড লেখার জায়গা", text: "বড় পাতায় কোড লেখা, চালানো আর শেয়ার করা" },
    ],
    next: "এরপর",
    nextItems: [
      { title: "আরও বিষয়ের কোর্স", text: "এখনকার কোর্সগুলো শেষ হলে" },
      { title: "দিশা", text: "আরও বুঝে, আরও দ্রুত উত্তর" },
    ],
    means: "আপনার জন্য এর মানে",
    meansItems: [
      "কোনো পাতার চেহারা বা জায়গা মাঝে মাঝে বদলাতে পারে।",
      "কোথাও ভুল বা অসম্পূর্ণ কিছু চোখে পড়তে পারে। জানালে ঠিক করা হবে।",
      "কাজ চলার সময়ও আপনার অগ্রগতি ও ফল জমা থাকে।",
    ],
    tell: "কিছু ভুল দেখলে বা কিছু চাইলে",
    tellText: "এক লাইন লিখলেই হবে। কোন পাতায় দেখেছেন, সেটা লিখলে তাড়াতাড়ি ঠিক হয়।",
    report: "আমাদের জানান",
    notices: "সব নোটিশ",
  },
  en: {
    title: "The site is still being built",
    intro: "Nirdeshona is a work in progress. Everything that is ready can be used now; the rest is added step by step.",
    strip: "The site is still being built, and new things are being added.",
    stripMore: "See what",
    link: "What's being built",
    updated: "Last updated",
    ready: "Ready to use",
    readyItems: [
      { title: "Exams and practice", text: "Model tests, your own quizzes and results with explanations", href: "/exams" },
      { title: "Courses", text: "HSC ICT and HSC English 2nd Paper", href: "/courses" },
      { title: "Tools", text: "CV, photos, PDF, calculators and more", href: "/tools" },
      { title: "Blog and groups", text: "Read, write and discuss", href: "/community" },
    ],
    now: "Being worked on now",
    nowItems: [
      { title: "English 2nd Paper questions", text: "More questions as the board asks them, and new synonym and antonym practice" },
      { title: "HSC English 1st Paper", text: "A new course on every lesson of the book and every question of the board" },
      { title: "Written ICT exams", text: "Exams with creative questions and model answers" },
      { title: "A place to write code", text: "Write, run and share code on a full page" },
    ],
    next: "After that",
    nextItems: [
      { title: "Courses in more subjects", text: "Once the present ones are finished" },
      { title: "Disha", text: "Better and quicker answers" },
    ],
    means: "What this means for you",
    meansItems: [
      "A page may change its look or its place now and then.",
      "You may come across a mistake or something unfinished. Tell us and it will be fixed.",
      "Your progress and results are kept while the work goes on.",
    ],
    tell: "Seen a mistake, or want something?",
    tellText: "One line is enough. Telling us which page it was helps us fix it sooner.",
    report: "Tell us",
    notices: "All notices",
  },
};
