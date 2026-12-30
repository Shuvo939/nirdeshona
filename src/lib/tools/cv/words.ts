import type { Doc, Lang, Section, SectionType } from "./model";

/** What is printed on the page, in the document's own language (not the site's). */
export const HEADS: Record<Lang, Record<Exclude<SectionType, "custom">, string>> = {
  bn: {
    objective: "ক্যারিয়ার উদ্দেশ্য", education: "শিক্ষাগত যোগ্যতা", experience: "কর্ম অভিজ্ঞতা", projects: "প্রকল্প", training: "প্রশিক্ষণ", publications: "প্রকাশনা", research: "গবেষণা", awards: "পুরস্কার ও অর্জন",
    volunteer: "স্বেচ্ছাসেবা ও সংগঠন", skills: "দক্ষতা", computer: "কম্পিউটার দক্ষতা", languages: "ভাষা", interests: "আগ্রহ", personal: "ব্যক্তিগত তথ্য", references: "রেফারেন্স", declaration: "ঘোষণা",
    family: "পারিবারিক তথ্য", profession: "পেশাগত তথ্য", partner: "যেমন জীবনসঙ্গী চাই", contact: "যোগাযোগ",
  },
  en: {
    objective: "Career objective", education: "Education", experience: "Work experience", projects: "Projects", training: "Training", publications: "Publications", research: "Research", awards: "Awards and achievements",
    volunteer: "Volunteering", skills: "Skills", computer: "Computer skills", languages: "Languages", interests: "Interests", personal: "Personal details", references: "References", declaration: "Declaration",
    family: "Family", profession: "Profession", partner: "Expectations", contact: "Contact",
  },
};
export const PRINT: Record<Lang, { result: string; declare: string; sign: string; date: string; contact: string; biodata: string; subject: string; degree: string; place: string; year: string }> = {
  bn: { result: "ফলাফল", declare: "আমি এই মর্মে ঘোষণা করছি যে উপরের সকল তথ্য সত্য ও সঠিক।", sign: "স্বাক্ষর", date: "তারিখ", contact: "যোগাযোগ", biodata: "জীবনবৃত্তান্ত", subject: "বিষয়", degree: "পরীক্ষা / ডিগ্রি", place: "প্রতিষ্ঠান", year: "সাল" },
  en: { result: "Result", declare: "I hereby declare that all the information given above is true and correct.", sign: "Signature", date: "Date", contact: "Contact", biodata: "Biodata", subject: "Subject", degree: "Exam / degree", place: "Institution", year: "Year" },
};
export const headOf = (s: Section, lang: Lang) => s.title.trim() || (s.type === "custom" ? "" : HEADS[lang][s.type]);

/** A CV with made-up details: only looked at, never saved over anyone's own. */
export function sample(base: Doc): Doc {
  const bn = base.lang === "bn";
  const person = bn
    ? { name: "দিশা হক", headline: base.kind === "biodata" ? "" : "হিসাব কর্মকর্তা", phone: "০১৭০০-০০০০০০", email: "disha@example.com", address: "মিরপুর ১০, ঢাকা", link: "", photo: "", sign: "" }
    : { name: "Disha Haque", headline: base.kind === "biodata" ? "" : "Accounts officer", phone: "01700-000000", email: "disha@example.com", address: "Mirpur 10, Dhaka", link: "", photo: "", sign: "" };
  const item = (title: string, place: string, time: string, result = "", details = "") => ({ title, place, time, result, details });
  const values: Partial<Record<SectionType, string[]>> = bn
    ? { personal: base.kind === "biodata" ? ["১ জানুয়ারি ১৯৯৮", "৫ ফুট ৪ ইঞ্চি", "বি+", "ইসলাম", "অবিবাহিত", "মিরপুর ১০, ঢাকা"] : ["আনিসুল হক", "নাসরিন হক", "১ জানুয়ারি ২০০১", "বাংলাদেশি", "ইসলাম", "অবিবাহিত"], profession: ["চাকরি", "হিসাব কর্মকর্তা", "এবিসি ট্রেডিং লিমিটেড", "ঢাকা"], family: ["আনিসুল হক", "শিক্ষক", "নাসরিন হক", "গৃহিণী", "এক ভাই, এক বোন", "সদর, কুমিল্লা"], contact: ["আনিসুল হক", "পিতা", "০১৮০০-০০০০০০"] }
    : { personal: base.kind === "biodata" ? ["1 January 1998", "5 ft 4 in", "B+", "Islam", "Unmarried", "Mirpur 10, Dhaka"] : ["Anisul Haque", "Nasrin Haque", "1 January 2001", "Bangladeshi", "Islam", "Unmarried"], profession: ["Job", "Accounts officer", "ABC Trading Ltd.", "Dhaka"], family: ["Anisul Haque", "Teacher", "Nasrin Haque", "Homemaker", "One brother, one sister", "Sadar, Cumilla"], contact: ["Anisul Haque", "Father", "01800-000000"] };
  const items: Partial<Record<SectionType, ReturnType<typeof item>[]>> = bn
    ? {
        education: [item("বিবিএ (হিসাববিজ্ঞান)", "জাতীয় বিশ্ববিদ্যালয়", "২০২৪", "সিজিপিএ ৩.৪০ / ৪.০০"), item("এইচএসসি (ব্যবসায় শিক্ষা)", "ঢাকা সিটি কলেজ", "২০১৯", "জিপিএ ৫.০০"), item("এসএসসি (ব্যবসায় শিক্ষা)", "মিরপুর উচ্চ বিদ্যালয়", "২০১৭", "জিপিএ ৪.৮৯")],
        experience: [item("ইন্টার্ন, হিসাব বিভাগ", "এবিসি ট্রেডিং লিমিটেড", "জানুয়ারি – জুন ২০২৪", "", "দৈনিক ক্যাশ বই ও ভাউচার সংরক্ষণ\nপ্রতি মাসে ব্যাংকের হিসাব মিলিয়ে প্রতিবেদন তৈরি")],
        references: [item("মো. সালাম", "সহকারী অধ্যাপক, ঢাকা সিটি কলেজ", "", "", "০১৮০০-০০০০০০")],
      }
    : {
        education: [item("BBA (Accounting)", "National University", "2024", "CGPA 3.40 / 4.00"), item("HSC (Business Studies)", "Dhaka City College", "2019", "GPA 5.00"), item("SSC (Business Studies)", "Mirpur High School", "2017", "GPA 4.89")],
        experience: [item("Intern, Accounts", "ABC Trading Ltd.", "Jan – Jun 2024", "", "Kept the daily cash book and vouchers\nPrepared the monthly bank reconciliation")],
        references: [item("Md. Salam", "Assistant Professor, Dhaka City College", "", "", "01800-000000")],
      };
  const texts: Partial<Record<SectionType, string>> = bn
    ? { objective: "হিসাবরক্ষণ ও স্প্রেডশিটের দক্ষতা কাজে লাগিয়ে এমন একটি প্রতিষ্ঠানে কাজ করতে চাই, যেখানে দায়িত্ব নিয়ে শেখা যায়।", skills: "Tally, MS Excel, বাংলা ও ইংরেজি টাইপিং, হিসাবরক্ষণ", languages: "বাংলা (মাতৃভাষা), ইংরেজি (ভালো)", partner: "শিক্ষিত, ভদ্র ও পরিবারমুখী।" }
    : { objective: "A careful graduate looking for a role in accounts where I can use my skills in bookkeeping and spreadsheets, take responsibility and keep learning.", skills: "Tally, MS Excel, Bangla and English typing, Bookkeeping", languages: "Bangla (native), English (good)", partner: "Educated, kind and close to family." };
  const letter = bn
    ? { date: "১৫ জানুয়ারি ২০২৭", to: "মানবসম্পদ ব্যবস্থাপক\nএবিসি ট্রেডিং লিমিটেড\nমতিঝিল, ঢাকা", subject: "হিসাব কর্মকর্তা পদের জন্য আবেদন", hello: "জনাব,", body: "আপনাদের বিজ্ঞপ্তিতে হিসাব কর্মকর্তা পদের কথা জেনে আবেদন করছি। আমি হিসাববিজ্ঞানে বিবিএ শেষ করেছি এবং ছয় মাস একটি ট্রেডিং প্রতিষ্ঠানের হিসাব বিভাগে ইন্টার্ন হিসেবে কাজ করেছি।\n\nসেখানে দৈনিক ক্যাশ বই ও ভাউচার রাখতাম এবং প্রতি মাসে ব্যাংকের হিসাব মেলাতাম।\n\nসাক্ষাৎকারে কথা বলার সুযোগ পেলে খুশি হব। জীবনবৃত্তান্ত সঙ্গে দিলাম।", bye: "বিনীত," }
    : { date: "15 January 2027", to: "HR Manager\nABC Trading Ltd.\nMotijheel, Dhaka", subject: "Application for the post of Accounts officer", hello: "Dear Sir or Madam,", body: "I am writing to apply for the post of Accounts officer. I have a BBA in Accounting and worked for six months as an intern in the accounts team of a trading company.\n\nThere I kept the daily cash book and vouchers and prepared the monthly bank reconciliation.\n\nI would be glad to talk about the post in an interview. My CV is attached.", bye: "Yours faithfully," };
  return {
    ...base, person, letter: base.kind === "letter" ? letter : base.letter,
    sections: base.sections.map((s) => ({ ...s, text: texts[s.type] ?? s.text, items: items[s.type] ?? s.items, facts: values[s.type] ? s.facts.map((f, i) => ({ ...f, value: values[s.type]![i] ?? "" })) : s.facts })),
  };
}
