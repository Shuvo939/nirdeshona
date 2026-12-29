/* The Pro gate's words. On their own so that code runners and the tutor (used across the site) don't pull the whole dictionary into the browser. */
export const ICT_PRO = {
  bn: {
    badge: "প্রো",
    lessonTitle: "এই পাঠের বাকি অংশ প্রো শিক্ষার্থীদের জন্য",
    toolTitle: "এটি প্রো ফিচার",
    text: "কোর্সটি কিনলে সব পাঠ, ল্যাব, কোডিং চ্যালেঞ্জ, প্লেগ্রাউন্ড, পরীক্ষা আর দিশা AI খুলে যাবে। একবার দিলেই হয়।",
    cta: "কোর্সটি কেনো",
    seeCourse: "কোর্সের বিস্তারিত",
    login: "লগইন করো",
    loading: "পাঠ খুলছে…",
    loadingTool: "খুলছে…",
    later: "এখন খোলা যাচ্ছে না। একটু পরে আবার চেষ্টা করো।",
    retry: "আবার চেষ্টা করো",
  },
  en: {
    badge: "Pro",
    lessonTitle: "The rest of this lesson is for Pro learners",
    toolTitle: "This is a Pro feature",
    text: "Buying the course opens every lesson, lab, coding challenge, the playground, tests and Disha AI. Pay once.",
    cta: "Buy the course",
    seeCourse: "Course details",
    login: "Sign in",
    loading: "Opening the lesson…",
    loadingTool: "Opening…",
    later: "This can't be opened right now. Please try again in a moment.",
    retry: "Try again",
  },
} as const;

const OTHER = {
  bn: "কোর্সটি কিনলে সব পাঠ, ল্যাব, লেখার স্টুডিও, চ্যালেঞ্জ, পরীক্ষা আর দিশা AI খুলে যাবে। একবার কিনলেই হবে।",
  en: "Buying the course opens every lesson, lab, the writing studio, challenges, tests and Disha AI. Pay once.",
};
/** What buying the course opens. */
export const proText = (kit: "ict" | "eng2", locale: "bn" | "en"): string => (kit === "ict" ? ICT_PRO[locale].text : OTHER[locale]);
