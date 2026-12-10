/** CV maker: the data shape, parsing from localStorage, and the headings in both CV languages. */

export type Edu = { degree: string; institute: string; year: string; result: string };
export type Job = { role: string; org: string; period: string; details: string };
export type Personal = { father: string; mother: string; dob: string; nationality: string; religion: string };
export type CvLang = "bn" | "en";

export type Cv = {
  lang: CvLang;
  name: string;
  headline: string;
  phone: string;
  email: string;
  address: string;
  /** Small JPEG data URL, or "". */
  photo: string;
  objective: string;
  education: Edu[];
  experience: Job[];
  skills: string;
  languages: string;
  personal: Personal;
  references: string;
};

export const MAX_ROWS = 8;
const MAX_TEXT = 2000;
const MAX_PHOTO = 120_000; // characters of data URL

export const emptyEdu = (): Edu => ({ degree: "", institute: "", year: "", result: "" });
export const emptyJob = (): Job => ({ role: "", org: "", period: "", details: "" });

export function emptyCv(lang: CvLang = "bn"): Cv {
  return {
    lang,
    name: "",
    headline: "",
    phone: "",
    email: "",
    address: "",
    photo: "",
    objective: "",
    education: [emptyEdu()],
    experience: [],
    skills: "",
    languages: "",
    personal: { father: "", mother: "", dob: "", nationality: "", religion: "" },
    references: "",
  };
}

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, MAX_TEXT) : "");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
function rows<T>(v: unknown, make: (o: Record<string, unknown>) => T): T[] {
  return Array.isArray(v) ? v.slice(0, MAX_ROWS).map((x) => make(obj(x))) : [];
}

/** Read a saved CV safely: anything missing or of the wrong type becomes empty. */
export function parseCv(raw: unknown): Cv {
  const o = obj(raw);
  const p = obj(o.personal);
  const photo = typeof o.photo === "string" ? o.photo : "";
  return {
    lang: o.lang === "en" ? "en" : "bn",
    name: str(o.name),
    headline: str(o.headline),
    phone: str(o.phone),
    email: str(o.email),
    address: str(o.address),
    photo: photo.startsWith("data:image/") && photo.length <= MAX_PHOTO ? photo : "",
    objective: str(o.objective),
    education: rows(o.education, (e) => ({ degree: str(e.degree), institute: str(e.institute), year: str(e.year), result: str(e.result) })),
    experience: rows(o.experience, (j) => ({ role: str(j.role), org: str(j.org), period: str(j.period), details: str(j.details) })),
    skills: str(o.skills),
    languages: str(o.languages),
    personal: { father: str(p.father), mother: str(p.mother), dob: str(p.dob), nationality: str(p.nationality), religion: str(p.religion) },
    references: str(o.references),
  };
}

/** "a, b; c" or one per line → ["a", "b", "c"]. */
export function splitList(s: string): string[] {
  return s
    .split(/[,;\n،।]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

/** Text with one item per line, empty lines dropped (job details, references). */
export const lines = (s: string) => s.split("\n").map((x) => x.replace(/^[\s•\-*]+/, "").trim()).filter(Boolean);

const filled = (o: object) => Object.values(o).some((v) => typeof v === "string" && v.trim() !== "");
export const usedEducation = (cv: Cv) => cv.education.filter(filled);
export const usedExperience = (cv: Cv) => cv.experience.filter(filled);
export const hasPersonal = (cv: Cv) => filled(cv.personal);

/** "CV - Rahim Uddin" style file name for Save as PDF. */
export const cvFileName = (cv: Cv) => `CV - ${cv.name.trim() || "Nirdeshona"}`;

/** Section headings and labels printed on the CV, in the CV's own language. */
export const CV_HEADS = {
  bn: {
    objective: "ক্যারিয়ার উদ্দেশ্য",
    education: "শিক্ষাগত যোগ্যতা",
    experience: "কর্ম অভিজ্ঞতা",
    skills: "দক্ষতা",
    languages: "ভাষা",
    personal: "ব্যক্তিগত তথ্য",
    references: "রেফারেন্স",
    father: "পিতার নাম",
    mother: "মাতার নাম",
    dob: "জন্ম তারিখ",
    nationality: "জাতীয়তা",
    religion: "ধর্ম",
    result: "ফলাফল",
    declaration: "আমি এই মর্মে ঘোষণা করছি যে উপরের সকল তথ্য সত্য ও সঠিক।",
    signature: "স্বাক্ষর",
  },
  en: {
    objective: "Career objective",
    education: "Education",
    experience: "Work experience",
    skills: "Skills",
    languages: "Languages",
    personal: "Personal details",
    references: "References",
    father: "Father's name",
    mother: "Mother's name",
    dob: "Date of birth",
    nationality: "Nationality",
    religion: "Religion",
    result: "Result",
    declaration: "I hereby declare that all the information given above is true and correct.",
    signature: "Signature",
  },
} as const;

/** A filled-in example so people can see what a good CV looks like. */
export function sampleCv(lang: CvLang): Cv {
  if (lang === "en")
    return {
      ...emptyCv("en"),
      name: "Rahim Uddin",
      headline: "Accounts officer",
      phone: "01700-000000",
      email: "rahim@example.com",
      address: "Mirpur 10, Dhaka",
      objective: "A careful and hard-working graduate looking for a role in accounts where I can use my skills in bookkeeping and spreadsheets and keep learning.",
      education: [
        { degree: "BBA (Accounting)", institute: "National University", year: "2024", result: "CGPA 3.40 / 4.00" },
        { degree: "HSC (Business Studies)", institute: "Dhaka College", year: "2019", result: "GPA 5.00" },
      ],
      experience: [{ role: "Intern, Accounts", org: "ABC Trading Ltd.", period: "Jan – Jun 2024", details: "Kept daily cash book and vouchers\nPrepared monthly bank reconciliation" }],
      skills: "Tally, MS Excel, Bangla and English typing, Bookkeeping",
      languages: "Bangla (native), English (good)",
      personal: { father: "Karim Uddin", mother: "Rokeya Begum", dob: "1 January 2001", nationality: "Bangladeshi", religion: "Islam" },
      references: "Md. Salam, Assistant Professor, Dhaka College, 01800-000000",
    };
  return {
    ...emptyCv("bn"),
    name: "রহিম উদ্দিন",
    headline: "হিসাব কর্মকর্তা",
    phone: "০১৭০০-০০০০০০",
    email: "rahim@example.com",
    address: "মিরপুর ১০, ঢাকা",
    objective: "একজন পরিশ্রমী ও যত্নশীল স্নাতক। হিসাবরক্ষণ ও স্প্রেডশিটের দক্ষতা কাজে লাগিয়ে প্রতিষ্ঠানের উন্নতিতে অবদান রাখতে এবং নিয়মিত নতুন কিছু শিখতে চাই।",
    education: [
      { degree: "বিবিএ (হিসাববিজ্ঞান)", institute: "জাতীয় বিশ্ববিদ্যালয়", year: "২০২৪", result: "সিজিপিএ ৩.৪০ / ৪.০০" },
      { degree: "এইচএসসি (ব্যবসায় শিক্ষা)", institute: "ঢাকা কলেজ", year: "২০১৯", result: "জিপিএ ৫.০০" },
    ],
    experience: [{ role: "ইন্টার্ন, হিসাব বিভাগ", org: "এবিসি ট্রেডিং লিমিটেড", period: "জানুয়ারি – জুন ২০২৪", details: "দৈনিক ক্যাশ বই ও ভাউচার সংরক্ষণ\nমাসিক ব্যাংক রিকনসিলিয়েশন তৈরি" }],
    skills: "Tally, MS Excel, বাংলা ও ইংরেজি টাইপিং, হিসাবরক্ষণ",
    languages: "বাংলা (মাতৃভাষা), ইংরেজি (ভালো)",
    personal: { father: "করিম উদ্দিন", mother: "রোকেয়া বেগম", dob: "১ জানুয়ারি ২০০১", nationality: "বাংলাদেশি", religion: "ইসলাম" },
    references: "মো. সালাম, সহকারী অধ্যাপক, ঢাকা কলেজ, ০১৮০০-০০০০০০",
  };
}
