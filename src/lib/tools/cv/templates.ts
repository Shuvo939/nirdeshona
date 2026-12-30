import type { DocKind } from "./model";

/*
 * The ready looks. A template says how the page is built and how the parts are drawn; the CSS is in
 * components/tools/cv/sheet.css (.cvx-*). All of them are our own drawing.
 */
export type Template = {
  id: string;
  for: DocKind;
  bn: string;
  en: string;
  /** Who it suits, in a few words. */
  bnFor: string;
  enFor: string;
  /** One column, or a narrow second one holding contact, skills, languages and personal details. */
  side: "none" | "left" | "right";
  /** The person's part: names in the CSS. */
  head: "line" | "center" | "band" | "split" | "plain" | "frame" | /** No name on top: an application. */ "none";
  /** Section headings. */
  mark: "rule" | "bar" | "box" | "caps" | "dot" | "ribbon";
  /** Education in a table, as government forms and offices like it. */
  table?: boolean;
  /** Skills as chips, or plain words with commas (what machines read best). */
  chips?: boolean;
  /** A drawn border round every page. */
  border?: "double" | "corner" | "leaf";
  /** Smaller letters and less space, to stay on one page. */
  dense?: boolean;
  color: string;
};

const t = (id: string, bn: string, en: string, bnFor: string, enFor: string, side: Template["side"], head: Template["head"], mark: Template["mark"], color: string, more: Partial<Template> = {}): Template => ({ id, for: "cv", bn, en, bnFor, enFor, side, head, mark, color, ...more });

export const TEMPLATES: Template[] = [
  t("classic", "সাধারণ", "Classic", "যেকোনো চাকরি", "Any job", "none", "line", "rule", "#111827"),
  t("govt", "সরকারি", "Government", "সরকারি ও আধা-সরকারি", "Government jobs", "none", "center", "box", "#1f2937", { table: true }),
  t("ats", "সফটওয়্যার-বান্ধব", "ATS friendly", "অনলাইনে জমা, বিদেশি প্রতিষ্ঠান", "Online portals, companies abroad", "none", "plain", "caps", "#111827"),
  t("corporate", "করপোরেট", "Corporate", "ব্যাংক ও বড় প্রতিষ্ঠান", "Banks and companies", "none", "band", "rule", "#1e3a5f"),
  t("fresher", "ফ্রেশার", "Fresher", "প্রথম চাকরি, ইন্টার্ন", "First job, internship", "none", "split", "bar", "#0f766e", { chips: true }),
  t("teacher", "শিক্ষক", "Teacher", "স্কুল, কলেজ, কোচিং", "Schools and colleges", "none", "center", "ribbon", "#14532d", { table: true }),
  t("academic", "একাডেমিক", "Academic", "ভর্তি, বৃত্তি, গবেষণা", "Admission, scholarship, research", "none", "center", "rule", "#3f3f46"),
  t("sidebar", "দুই কলাম", "Two columns", "আইটি, এনজিও, মার্কেটিং", "IT, NGO, marketing", "left", "split", "bar", "#1d4ed8", { chips: true }),
  t("margin", "ডান কলাম", "Right column", "অভিজ্ঞ পেশাজীবী", "Experienced people", "right", "line", "caps", "#334155"),
  t("bold", "উজ্জ্বল", "Bold", "ডিজাইন, মিডিয়া, বিক্রয়", "Design, media, sales", "left", "band", "ribbon", "#9f1239", { chips: true }),
  t("elegant", "মার্জিত", "Elegant", "ব্যবস্থাপনা, প্রশাসন", "Management, administration", "none", "center", "dot", "#7c2d12"),
  t("compact", "এক পাতা", "One page", "অনেক তথ্য, কম জায়গা", "Much to say in little room", "right", "plain", "bar", "#374151", { dense: true }),
  { ...t("border", "নকশা বর্ডার", "Fine border", "বিয়ের বায়োডাটা", "Marriage biodata", "none", "center", "dot", "#7f1d1d", { border: "corner" }), for: "biodata" },
  { ...t("leaf", "পাতার নকশা", "Leaves", "বিয়ের বায়োডাটা", "Marriage biodata", "none", "center", "ribbon", "#14532d", { border: "leaf", dense: true }), for: "biodata" },
  { ...t("simple", "সাদামাটা", "Simple", "বিয়ের বায়োডাটা", "Marriage biodata", "none", "split", "bar", "#1e3a5f", { border: "double" }), for: "biodata" },
  { ...t("letter", "সাধারণ চিঠি", "Plain letter", "যেকোনো আবেদন", "Any application", "none", "line", "rule", "#111827"), for: "letter" },
  { ...t("letterBand", "রঙিন শিরোনাম", "Coloured head", "করপোরেট", "Companies", "none", "band", "rule", "#1e3a5f"), for: "letter" },
  { ...t("letterCenter", "মাঝখানে নাম", "Centred name", "শিক্ষা ও প্রশাসন", "Education, administration", "none", "center", "rule", "#14532d"), for: "letter" },
  { ...t("application", "দরখাস্তের মতো", "Application", "ওপরে নাম ছাড়া", "No name on top", "none", "none", "rule", "#111827"), for: "letter" },
];
export const templatesFor = (k: DocKind) => TEMPLATES.filter((x) => x.for === k);
/** A template that is gone or belongs to another kind of document: the first of its kind. */
export const templateOf = (id: string, k: DocKind): Template => TEMPLATES.find((x) => x.id === id && x.for === k) ?? templatesFor(k)[0];

/** Dark enough for white words on them and for headings on white paper. */
export const COLORS = ["#111827", "#1e3a5f", "#1d4ed8", "#0f766e", "#14532d", "#7f1d1d", "#9f1239", "#7c2d12", "#5b21b6", "#334155"];

/** The parts that stand in the narrow column, when there is one. */
export const SIDE_TYPES = new Set(["skills", "computer", "languages", "interests", "personal"]);
