import type { Locale } from "./config";

/** Words of the sidebars on the main site's own pages (components/layout/areas.tsx). */
const bn = {
  learn: "শেখা ও পরীক্ষা", info: "তথ্য ও সাহায্য", people: "কমিউনিটি",
  classes: "শ্রেণি ও পরীক্ষা",
  ask: { title: "দিশাকে জিজ্ঞেস করুন", learn: "কোন পরীক্ষা দেবেন, কী দিয়ে শুরু করবেন, কোনো অঙ্ক বা নিয়ম: লিখলেই উত্তর।", info: "সাইটের কোনো কিছু বুঝতে না পারলে বা খুঁজে না পেলে লিখুন, সাথে সাথে উত্তর।", go: "প্রশ্ন করুন" },
  circulars: "আবেদনের শেষ তারিখ", courses: "কোর্স", help: "যা বেশি জানতে চান সবাই", all: "সব",
};
const en: typeof bn = {
  learn: "Learn and exams", info: "Information and help", people: "Community",
  classes: "Classes and exams",
  ask: { title: "Ask Disha", learn: "Which exam to take, where to start, a sum or a rule: write it and get the answer.", info: "Something on the site is unclear or hard to find? Write it and get the answer at once.", go: "Ask" },
  circulars: "Last dates to apply", courses: "Courses", help: "What people ask most", all: "All",
};
export const areaText = (l: Locale) => (l === "bn" ? bn : en);
