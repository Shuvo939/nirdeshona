import type { Role } from "@/lib/auth/roles";

/** Who a documentation section is for. Team sections are served only to that role and up. */
export type DocSection = {
  id: string;
  team: boolean;
  /** Lowest role that may read it (team sections only). */
  min: Role;
  icon:
    | "rocket"
    | "graduation"
    | "presentation"
    | "sparkles"
    | "pen"
    | "shield"
    | "code";
  title: { bn: string; en: string };
  blurb: { bn: string; en: string };
};

export const DOC_SECTIONS: DocSection[] = [
  {
    id: "start",
    team: false,
    min: "student",
    icon: "rocket",
    title: { bn: "শুরু করুন", en: "Getting started" },
    blurb: {
      bn: "নির্দেশনা কী, অ্যাকাউন্ট, ড্যাশবোর্ড আর অ্যাপের মতো ব্যবহার।",
      en: "What Nirdeshona is, your account, the dashboard and using it like an app.",
    },
  },
  {
    id: "learners",
    team: false,
    min: "student",
    icon: "graduation",
    title: { bn: "শিক্ষার্থীদের জন্য", en: "For learners" },
    blurb: {
      bn: "পরীক্ষা, ফলাফল, রিভিশন, কোর্স, সার্টিফিকেট, কমিউনিটি আর বার্তা।",
      en: "Exams, results, revision, courses, certificates, community and messages.",
    },
  },
  {
    id: "teachers",
    team: false,
    min: "student",
    icon: "presentation",
    title: { bn: "শিক্ষকদের জন্য", en: "For teachers" },
    blurb: {
      bn: "প্রশ্নব্যাংক, পরীক্ষা তৈরি, খাতা দেখা আর কোর্স বানানো।",
      en: "Question bank, building exams, marking and creating courses.",
    },
  },
  {
    id: "updates",
    team: false,
    min: "student",
    icon: "sparkles",
    title: { bn: "নতুন কী এল", en: "What's new" },
    blurb: {
      bn: "সাম্প্রতিক নতুন ফিচার আর পরিবর্তনের তালিকা।",
      en: "Recent features and changes.",
    },
  },
  {
    id: "editors",
    team: true,
    min: "editor",
    icon: "pen",
    title: { bn: "সম্পাদক", en: "Editors" },
    blurb: {
      bn: "লেখা, অনুবাদ, ডকুমেন্ট, মিডিয়া, মডারেশন আর সাহায্য কেন্দ্র।",
      en: "Articles, translations, documents, media, moderation and the help centre.",
    },
  },
  {
    id: "admins",
    team: true,
    min: "admin",
    icon: "shield",
    title: { bn: "অ্যাডমিন", en: "Admins" },
    blurb: {
      bn: "ব্যবহারকারী ও ভূমিকা, সেটিংস, প্ল্যান, ইমেইল আর পর্যবেক্ষণ।",
      en: "Users and roles, settings, plans, e-mail and monitoring.",
    },
  },
  {
    id: "developers",
    team: true,
    min: "admin",
    icon: "code",
    title: { bn: "ডেভেলপার", en: "Developers" },
    blurb: {
      bn: "আর্কিটেকচার, লোকাল সেটআপ, ডিপ্লয় আর কোডের নিয়ম।",
      en: "Architecture, local setup, deployment and code conventions.",
    },
  },
];

export const sectionOf = (id: string) => DOC_SECTIONS.find((s) => s.id === id);
