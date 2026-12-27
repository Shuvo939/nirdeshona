import type { Locale } from "./config";

/** Words of the footers under a page that has a sidebar (components/layout/side-footer.tsx). */
const bn = {
  home: {
    title: "এরপর কী করবেন?",
    practice: "অনুশীলন", practiceText: "বিষয় বেছে এখনই",
    study: "রিভিশন", studyText: "ভুলগুলো আবার দেখুন",
    courses: "কোর্স", coursesText: "ধাপে ধাপে শিখুন",
    disha: "দিশাকে জিজ্ঞেস করুন", dishaText: "যা বোঝেননি, লিখুন",
  },
  community: { title: "আপনার একটা উত্তর কারও পড়া সহজ করে দিতে পারে", text: "গ্রুপে প্রশ্নের উত্তর দিন, নিজের নোট শেয়ার করুন। অবদানের জন্য পয়েন্ট পাবেন।", groups: "গ্রুপ খুঁজুন", board: "অবদানের লিডারবোর্ড", rules: "নিয়মকানুন" },
  article: {
    read: "আরও পড়ুন", blog: "নির্দেশনা ব্লগ", quotes: "বাণী", documents: "ডকুমেন্টস",
    act: "পড়ার পরে", exams: "পরীক্ষা দিন", courses: "কোর্স করুন", groups: "গ্রুপে আলোচনা করুন",
    fix: "লেখাটা নিয়ে", report: "ভুল জানান", write: "আমাদের জন্য লিখুন", about: "আমরা কারা",
  },
  help: { title: "উত্তর পেলেন না?", text: "দিশা এখনই উত্তর দেবে। তাতেও না হলে আমাদের দল দেখবে।", disha: "দিশাকে লিখুন", contact: "আমাদের লিখুন", faq: "সাধারণ জিজ্ঞাসা", docs: "ডকুমেন্টেশন" },
  docs: { title: "ডকুমেন্টেশন", text: "কিছু পুরোনো বা ভুল মনে হলে জানান, ঠিক করে দেব।", report: "ভুল জানান", news: "নতুন কী এল", help: "সাহায্য কেন্দ্র", back: "মূল সাইট" },
  studio: {
    title: "নতুন কিছু বানান",
    exam: "পরীক্ষা", examText: "প্রশ্ন সাজিয়ে প্রকাশ করুন",
    question: "প্রশ্ন", questionText: "প্রশ্নব্যাংকে যোগ করুন",
    course: "কোর্স", courseText: "পাঠ আর কুইজ সাজান",
    guide: "নির্মাতার গাইড", guideText: "কীভাবে শুরু করবেন",
  },
  settings: { title: "আপনার তথ্য আপনারই", text: "কী রাখি, কেন রাখি আর কীভাবে মুছবেন, সব লেখা আছে।", privacy: "গোপনীয়তা নীতি", data: "আমার তথ্য ও অ্যাকাউন্ট", help: "নিরাপত্তা নিয়ে সাহায্য" },
};
const en: typeof bn = {
  home: {
    title: "What next?",
    practice: "Practise", practiceText: "Pick a subject and start",
    study: "Revise", studyText: "Go over your mistakes",
    courses: "Courses", coursesText: "Learn step by step",
    disha: "Ask Disha", dishaText: "Write what is unclear",
  },
  community: { title: "One answer from you can make someone's studies easier", text: "Answer questions in a group or share your notes. You earn points for helping.", groups: "Find a group", board: "Contribution leaderboard", rules: "Rules" },
  article: {
    read: "Read more", blog: "Nirdeshona blog", quotes: "Quotes", documents: "Documents",
    act: "After reading", exams: "Take an exam", courses: "Take a course", groups: "Discuss in a group",
    fix: "About this blog post", report: "Report a mistake", write: "Write for us", about: "Who we are",
  },
  help: { title: "Didn't find your answer?", text: "Disha answers right away. If that isn't enough, our team will look at it.", disha: "Write to Disha", contact: "Write to us", faq: "Common questions", docs: "Documentation" },
  docs: { title: "Documentation", text: "Tell us if something looks old or wrong and we'll fix it.", report: "Report a mistake", news: "What's new", help: "Help centre", back: "Main site" },
  studio: {
    title: "Make something new",
    exam: "Exam", examText: "Arrange questions and publish",
    question: "Question", questionText: "Add to the question bank",
    course: "Course", courseText: "Arrange lessons and quizzes",
    guide: "Maker's guide", guideText: "How to get started",
  },
  settings: { title: "Your data is yours", text: "What we keep, why, and how to delete it is all written down.", privacy: "Privacy policy", data: "My data and account", help: "Help with security" },
};

export const sideFooterText = (locale: Locale) => (locale === "bn" ? bn : en);
