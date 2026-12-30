import type { Doc, DocKind, FontId, Look } from "./model";
import { newExtras } from "./style";

/*
 * The ready looks. A template says how the page is built and how the parts are drawn; the CSS is in
 * components/tools/cv/sheet.css (.cvx-*). All of them are our own drawing.
 */
export const MARKS = ["rule", "bar", "box", "caps", "dot", "ribbon", "short", "sides", "pill", "double", "block", "icon", "plain"] as const;
export type Mark = (typeof MARKS)[number];
export const SIDES_OF = ["none", "left", "right"] as const;
export type SideOf = (typeof SIDES_OF)[number];
/** What people look for; a template can be in more than one. */
export const TONES = ["simple", "modern", "formal", "creative", "compact"] as const;
export type Tone = (typeof TONES)[number];
export const BORDERS = ["double", "corner", "leaf", "flower", "star", "kalka", "deco", "wave", "beads"] as const;
export type Border = (typeof BORDERS)[number];
/** The person's part. "side": in the narrow column; "none": no name on top, an application. */
export const HEADS_OF = ["line", "center", "band", "split", "plain", "card", "two", "initial", "boxed", "under", "double", "banner", "arc", "corner", "strip", "edge", "side", "none"] as const;
export type Head = (typeof HEADS_OF)[number];

export type Template = {
  id: string;
  for: DocKind;
  bn: string;
  en: string;
  /** Who it suits, in a few words. */
  bnFor: string;
  enFor: string;
  tones: Tone[];
  /** One column, or a narrow second one holding contact, skills, languages and personal details. */
  side: SideOf;
  /** Behind the narrow column. */
  fill?: "tint" | "solid" | "line";
  /** The person's part: names in the CSS. "side": in the narrow column; "none": no name on top, an application. */
  head: Head;
  /** Section headings. */
  mark: Mark;
  /** Headings stand in a column of their own at the left of the words. */
  hang?: boolean;
  /** Jobs and exams: along a line with dots, or with the dates at the left. */
  list?: "time" | "date";
  /** Education in a table, as government forms and offices like it. */
  table?: boolean;
  /** Skills as chips or in two columns; else plain words with commas (what machines read best). */
  tags?: "chips" | "cols" | "bars";
  /** Names and facts on ruled lines. */
  lined?: boolean;
  /** A drawn border round every page. */
  border?: Border;
  /** Smaller letters and less space, to stay on one page. */
  dense?: boolean;
  font?: FontId;
  round?: boolean;
  color: string;
};

type More = Partial<Omit<Template, "id" | "for">>;
const make = (kind: DocKind) => (id: string, bn: string, en: string, bnFor: string, enFor: string, tones: Tone[], head: Template["head"], mark: Mark, color: string, more: More = {}): Template => ({ id, for: kind, bn, en, bnFor, enFor, tones, side: "none", head, mark, color, ...more });
const cv = make("cv");
const bio = make("biodata");
const letter = make("letter");
const WED = ["বিয়ের বায়োডাটা", "Marriage biodata"] as const;

export const TEMPLATES: Template[] = [
  cv("classic", "সাধারণ", "Classic", "যেকোনো চাকরি", "Any job", ["simple"], "line", "rule", "#111827"),
  cv("govt", "সরকারি", "Government", "সরকারি ও আধা-সরকারি", "Government jobs", ["formal"], "center", "box", "#1f2937", { table: true }),
  cv("ats", "সফটওয়্যার-বান্ধব", "ATS friendly", "অনলাইনে জমা, বিদেশি প্রতিষ্ঠান", "Online portals, companies abroad", ["simple"], "plain", "caps", "#111827"),
  cv("corporate", "করপোরেট", "Corporate", "ব্যাংক ও বড় প্রতিষ্ঠান", "Banks and companies", ["formal", "modern"], "band", "rule", "#1e3a5f"),
  cv("fresher", "ফ্রেশার", "Fresher", "প্রথম চাকরি, ইন্টার্ন", "First job, internship", ["simple", "modern"], "split", "bar", "#0f766e", { tags: "chips" }),
  cv("timeline", "সময়রেখা", "Timeline", "ধাপে ধাপে এগোনো কাজ", "A career step by step", ["modern"], "under", "short", "#1d4ed8", { list: "time", tags: "chips" }),
  cv("solid", "গাঢ় কলাম", "Dark column", "আইটি, টেলিকম, এনজিও", "IT, telecom, NGO", ["modern"], "side", "short", "#1e293b", { side: "left", fill: "solid", round: true }),
  cv("teacher", "শিক্ষক", "Teacher", "স্কুল, কলেজ, কোচিং", "Schools and colleges", ["formal"], "center", "ribbon", "#14532d", { table: true }),
  cv("sidebar", "দুই কলাম", "Two columns", "আইটি, এনজিও, মার্কেটিং", "IT, NGO, marketing", ["modern"], "split", "bar", "#1d4ed8", { side: "left", tags: "chips" }),
  cv("hang", "পাশে শিরোনাম", "Side headings", "ব্যবস্থাপক, পরামর্শক", "Managers, consultants", ["modern", "simple"], "line", "rule", "#334155", { hang: true }),
  cv("icons", "আইকন", "Icons", "ডিজিটাল ও স্টার্টআপ", "Digital work, start-ups", ["modern", "creative"], "card", "icon", "#0369a1", { tags: "chips" }),
  cv("academic", "একাডেমিক", "Academic", "ভর্তি, বৃত্তি, গবেষণা", "Admission, scholarship, research", ["formal", "simple"], "center", "rule", "#3f3f46", { font: "serif" }),
  cv("dates", "তারিখ বামে", "Dates first", "অনেক জায়গায় কাজ করেছেন", "Many places worked", ["simple", "modern"], "two", "rule", "#0f766e", { list: "date" }),
  cv("margin", "ডান কলাম", "Right column", "অভিজ্ঞ পেশাজীবী", "Experienced people", ["modern"], "line", "caps", "#334155", { side: "right" }),
  cv("bold", "উজ্জ্বল", "Bold", "ডিজাইন, মিডিয়া, বিক্রয়", "Design, media, sales", ["creative"], "band", "ribbon", "#9f1239", { side: "left", tags: "chips" }),
  cv("elegant", "মার্জিত", "Elegant", "ব্যবস্থাপনা, প্রশাসন", "Management, administration", ["formal"], "center", "dot", "#7c2d12"),
  cv("compact", "এক পাতা", "One page", "অনেক তথ্য, কম জায়গা", "Much to say in little room", ["compact"], "plain", "bar", "#374151", { side: "right", dense: true }),
  cv("monogram", "নামের অক্ষর", "Monogram", "ছবি ছাড়া সিভি", "A CV without a photo", ["modern"], "initial", "short", "#5b21b6"),
  cv("banner", "মাঝখানে ছবি", "Centred photo", "হোটেল, এয়ারলাইনস, অভ্যর্থনা", "Hotels, airlines, front desk", ["creative", "modern"], "banner", "sides", "#0f766e", { round: true, tags: "chips" }),
  cv("arc", "বাঁকা শিরোনাম", "Curved head", "ইভেন্ট, শিক্ষা, এনজিও", "Events, education, NGO", ["creative"], "arc", "pill", "#7c3aed", { round: true, tags: "chips" }),
  cv("lawyer", "আইন ও প্রশাসন", "Law", "আইনজীবী, কর্মকর্তা", "Lawyers, officers", ["formal"], "double", "sides", "#1f2937", { font: "tiro" }),
  cv("doctor", "স্বাস্থ্যসেবা", "Healthcare", "চিকিৎসক, নার্স, ফার্মাসিস্ট", "Doctors, nurses, pharmacists", ["formal", "modern"], "split", "icon", "#0e7490", { side: "right", fill: "tint" }),
  cv("engineer", "প্রকৌশলী", "Engineer", "প্রকৌশল, কারিগরি", "Engineering, technical", ["modern"], "two", "block", "#1e40af", { tags: "cols", list: "date" }),
  cv("developer", "সফটওয়্যার", "Developer", "প্রোগ্রামার, ডেটা", "Programmers, data", ["modern"], "side", "caps", "#0f172a", { side: "left", fill: "line", tags: "chips" }),
  cv("banker", "ব্যাংকার", "Banker", "ব্যাংক, বীমা, হিসাব", "Banks, insurance, accounts", ["formal"], "strip", "double", "#14532d", { table: true }),
  cv("sales", "বিক্রয়", "Sales", "বিক্রয়, বিপণন", "Sales, marketing", ["creative", "modern"], "corner", "bar", "#c2410c", { tags: "chips" }),
  cv("ngo", "উন্নয়ন সংস্থা", "NGO", "এনজিও, প্রকল্প", "NGO, projects", ["formal", "modern"], "edge", "short", "#15803d", { list: "date" }),
  cv("intern", "ইন্টার্ন", "Intern", "ছাত্রছাত্রী, খণ্ডকালীন", "Students, part-time", ["simple", "compact"], "card", "pill", "#2563eb", { tags: "chips", dense: true }),
  cv("minimal", "নিরিবিলি", "Quiet", "যেকোনো চাকরি", "Any job", ["simple"], "under", "plain", "#111827"),
  cv("serif", "বইয়ের মতো", "Bookish", "লেখক, গবেষক, গ্রন্থাগার", "Writers, research, library", ["simple", "formal"], "center", "sides", "#44403c", { font: "tiro" }),
  cv("poster", "পোস্টার", "Poster", "ডিজাইনার, শিল্পী", "Designers, artists", ["creative"], "side", "block", "#be123c", { side: "right", fill: "solid", tags: "chips", font: "baloo" }),
  cv("clean", "ঝকঝকে", "Clean", "অফিস সহকারী, কল সেন্টার", "Office, call centre", ["simple"], "boxed", "rule", "#0369a1"),
  cv("executive", "ঊর্ধ্বতন", "Executive", "পরিচালক, ঊর্ধ্বতন পদ", "Directors, senior posts", ["formal"], "band", "caps", "#111827", { side: "right", fill: "line", font: "serif" }),
  cv("abroad", "বিদেশে কাজ", "Work abroad", "প্রবাসে চাকরি, ভিসা", "Jobs abroad, visas", ["formal"], "split", "block", "#1e3a5f", { lined: true, table: true }),
  cv("driver", "দক্ষ কর্মী", "Skilled worker", "চালক, ইলেকট্রিশিয়ান, দর্জি", "Drivers, electricians, tailors", ["simple"], "strip", "box", "#b45309", { lined: true }),
  cv("security", "নিরাপত্তা", "Security", "নিরাপত্তা, প্রতিরক্ষা", "Security, defence", ["formal"], "boxed", "block", "#3f6212", { lined: true, table: true }),
  cv("journal", "সাংবাদিক", "Journalist", "গণমাধ্যম, লেখালেখি", "Media, writing", ["creative", "simple"], "double", "caps", "#7f1d1d", { side: "right", fill: "line", font: "serif" }),
  cv("pastel", "হালকা রং", "Soft", "শিক্ষা, শিশু, সেবা", "Education, children, care", ["creative"], "arc", "icon", "#0f766e", { side: "left", tags: "chips", round: true }),
  cv("vertical", "খাড়া দাগ", "Upright line", "প্রকল্প ব্যবস্থাপক", "Project managers", ["modern"], "edge", "ribbon", "#4338ca", { list: "time" }),
  cv("ledger", "ছক", "Ruled", "হিসাব, তথ্য এন্ট্রি", "Accounts, data entry", ["simple", "formal"], "line", "block", "#374151", { lined: true, table: true, tags: "cols" }),
  cv("twopage", "বিস্তারিত", "Detailed", "দীর্ঘ অভিজ্ঞতা, গবেষণা", "Long careers, research", ["formal"], "two", "dot", "#7c2d12", { hang: true, font: "serif" }),
  cv("tiny", "ঠাসা", "Dense", "এক পাতায় সব", "Everything on one page", ["compact", "simple"], "two", "caps", "#111827", { dense: true, tags: "cols" }),
  cv("compactside", "ছোট গাঢ় কলাম", "Compact column", "এক পাতায় দুই কলাম", "Two columns on one page", ["compact", "modern"], "side", "bar", "#0f766e", { side: "left", fill: "solid", dense: true }),
  cv("ribbonline", "ফিতা", "Ribbons", "দোকান, সেবা, হোটেল", "Shops, services, hotels", ["creative"], "banner", "ribbon", "#a21caf", { list: "time" }),

  bio("border", "নকশা বর্ডার", "Fine border", ...WED, ["formal"], "center", "dot", "#7f1d1d", { border: "corner" }),
  bio("leaf", "পাতার নকশা", "Leaves", ...WED, ["creative"], "center", "ribbon", "#14532d", { border: "leaf", dense: true }),
  bio("simple", "সাদামাটা", "Simple", ...WED, ["simple"], "split", "bar", "#1e3a5f", { border: "double" }),
  bio("flower", "ফুল", "Flowers", ...WED, ["creative"], "center", "sides", "#9d174d", { border: "flower", font: "tiro", dense: true }),
  bio("star", "তারার নকশা", "Stars", ...WED, ["formal"], "center", "pill", "#065f46", { border: "star", dense: true }),
  bio("kalka", "কলকা", "Paisley", ...WED, ["creative"], "center", "ribbon", "#9a3412", { border: "kalka", lined: true, dense: true }),
  bio("deco", "সোনালি কোণ", "Golden corners", ...WED, ["modern", "formal"], "under", "short", "#92400e", { border: "deco", font: "serif", dense: true }),
  bio("wave", "ঢেউ", "Waves", ...WED, ["simple"], "center", "double", "#1e40af", { border: "wave", lined: true, dense: true }),
  bio("beads", "পুঁতি", "Beads", ...WED, ["creative"], "boxed", "sides", "#6b21a8", { border: "beads", dense: true }),
  bio("bioside", "দুই কলাম", "Two columns", "ছবি বড়, তথ্য পাশে", "A big photo, facts beside it", ["modern"], "side", "short", "#7f1d1d", { side: "left", fill: "tint", round: true }),
  bio("bioicon", "আধুনিক", "Modern", ...WED, ["modern"], "card", "icon", "#0f766e", { round: true, lined: true, dense: true }),
  bio("biobanner", "মাঝখানে ছবি", "Centred photo", ...WED, ["modern", "creative"], "banner", "sides", "#881337", { round: true, dense: true }),

  letter("letter", "সাধারণ চিঠি", "Plain letter", "যেকোনো আবেদন", "Any application", ["simple"], "line", "rule", "#111827"),
  letter("letterBand", "রঙিন শিরোনাম", "Coloured head", "করপোরেট", "Companies", ["modern", "formal"], "band", "rule", "#1e3a5f"),
  letter("letterCenter", "মাঝখানে নাম", "Centred name", "শিক্ষা ও প্রশাসন", "Education, administration", ["formal"], "center", "rule", "#14532d"),
  letter("application", "দরখাস্তের মতো", "Application", "ওপরে নাম ছাড়া", "No name on top", ["simple", "formal"], "none", "rule", "#111827"),
  letter("letterTwo", "ঠিকানা ডানে", "Address at right", "অভিজ্ঞ পেশাজীবী", "Experienced people", ["modern"], "two", "rule", "#334155"),
  letter("letterSide", "পাশে যোগাযোগ", "Contact beside", "আইটি, ডিজাইন", "IT, design", ["modern", "creative"], "side", "short", "#0f172a", { side: "left", fill: "solid" }),
  letter("letterMono", "নামের অক্ষর", "Monogram", "স্টার্টআপ, ডিজিটাল", "Start-ups, digital", ["modern"], "initial", "rule", "#5b21b6"),
  letter("letterCard", "হালকা শিরোনাম", "Soft head", "এনজিও, শিক্ষা", "NGO, education", ["creative"], "card", "rule", "#0f766e"),
  letter("letterSerif", "বইয়ের মতো", "Bookish", "আইন, গবেষণা", "Law, research", ["formal"], "double", "rule", "#44403c", { font: "tiro" }),
  letter("letterCorner", "রঙিন কোণ", "Coloured corner", "বিক্রয়, মিডিয়া", "Sales, media", ["creative"], "corner", "rule", "#c2410c"),
];
export const templatesFor = (k: DocKind) => TEMPLATES.filter((x) => x.for === k);
/** A template that is gone or belongs to another kind of document: the first of its kind. */
export const templateOf = (id: string, k: DocKind): Template => TEMPLATES.find((x) => x.id === id && x.for === k) ?? templatesFor(k)[0];
/** One column, plain words, nothing in a table: what the software of a job portal reads without a slip. */
export const machineReads = (t: Template) => t.side === "none" && !t.table && !t.hang && t.list !== "date" && t.tags !== "cols" && !t.border;

/** The look with another template: what was changed on the old one goes, the paper, sizes, photo and foot stay. */
export const dress = (l: Look, template: string, color = ""): Look => ({ ...l, template, color, font: "", mark: "", side: "", ...pageOwn() });
const pageOwn = () => {
  const { back, text, align, head, fill, border, deco, col, list, tags, table, lined, top } = newExtras();
  return { back, text, align, head, fill, border, deco, col, list, tags, table, lined, top };
};

/** The template with what the person changed in it. */
export function lookOf(d: Doc): Template {
  const t = templateOf(d.look.template, d.kind);
  const l = d.look;
  const own = <T extends string>(v: T | "", or: T | undefined): T | undefined => v || or;
  const out: Template = {
    ...t, mark: l.mark || t.mark, side: l.side || t.side, head: l.head || t.head, fill: own(l.fill, t.fill), border: l.border === "none" ? undefined : own(l.border, t.border),
    list: l.list ? (l.list === "plain" ? undefined : l.list) : t.list, tags: l.tags ? (l.tags === "plain" ? undefined : l.tags) : t.tags,
    table: l.table ? l.table === "on" : t.table, lined: l.lined ? l.lined === "on" : t.lined,
  };
  // A name that stood in the narrow column needs another place when there is none.
  if (out.side === "none" && out.head === "side") out.head = "line";
  if (out.side !== "none") out.hang = false;
  return out;
}

/** Dark enough for white words on them and for headings on white paper. */
export const COLORS = ["#111827", "#1e3a5f", "#1d4ed8", "#0f766e", "#14532d", "#7f1d1d", "#9f1239", "#7c2d12", "#5b21b6", "#334155"];

/** The parts that stand in the narrow column, when there is one. */
export const SIDE_TYPES = new Set(["skills", "computer", "languages", "interests", "personal"]);
