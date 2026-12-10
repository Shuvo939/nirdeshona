/** Letter / application maker: ready-made formal letters with blanks the user fills in. */

export type LetterLang = "bn" | "en";
export type FieldDef = { k: string; bn: string; en: string; long?: boolean; ph?: Record<LetterLang, string> };
type Parts = { to: string; subject: string; greet: string; body: string; close: string };
export type Template = { key: string; bn: string; en: string; fields: string[]; text: Record<LetterLang, Parts> };

/** Every blank, shared across templates so a name typed once fills every letter. */
export const FIELDS: Record<string, FieldDef> = {
  name: { k: "name", bn: "আপনার নাম", en: "Your name" },
  school: { k: "school", bn: "প্রতিষ্ঠানের নাম", en: "School / college" },
  place: { k: "place", bn: "প্রতিষ্ঠানের ঠিকানা", en: "Its address" },
  head: { k: "head", bn: "যাঁর কাছে (পদবি)", en: "Addressed to (title)", ph: { bn: "যেমন: প্রধান শিক্ষক", en: "e.g. The Headmaster" } },
  class: { k: "class", bn: "শ্রেণি", en: "Class" },
  section: { k: "section", bn: "শাখা", en: "Section" },
  roll: { k: "roll", bn: "রোল", en: "Roll" },
  from: { k: "from", bn: "শুরুর তারিখ", en: "From (date)" },
  till: { k: "till", bn: "শেষ তারিখ", en: "Until (date)" },
  days: { k: "days", bn: "কত দিন", en: "Number of days" },
  reason: { k: "reason", bn: "কারণ", en: "Reason", long: true, ph: { bn: "পুরো বাক্যে লিখুন, যেমন: গত সপ্তাহে আমি হঠাৎ জ্বরে আক্রান্ত হয়েছিলাম।", en: "A full sentence, e.g. I suddenly fell ill with fever last week." } },
  org: { k: "org", bn: "প্রতিষ্ঠান / অফিসের নাম", en: "Organisation / office" },
  post: { k: "post", bn: "পদের নাম", en: "Post" },
  source: { k: "source", bn: "বিজ্ঞপ্তি কোথায় দেখেছেন", en: "Where you saw the vacancy", ph: { bn: "যেমন: ১০ ডিসেম্বর ২০২৬ তারিখে দৈনিক প্রথম আলোতে", en: "e.g. the Daily Star of 10 December 2026" } },
  qualification: { k: "qualification", bn: "আপনার যোগ্যতা ও অভিজ্ঞতা", en: "Your qualifications and experience", long: true, ph: { bn: "যেমন: আমি জাতীয় বিশ্ববিদ্যালয় থেকে বিবিএ পাস করেছি এবং কম্পিউটারে দক্ষ।", en: "e.g. I hold a BBA from National University and am skilled with computers." } },
  designation: { k: "designation", bn: "আপনার পদবি", en: "Your designation" },
  address: { k: "address", bn: "আপনার ঠিকানা", en: "Your address" },
  phone: { k: "phone", bn: "মোবাইল", en: "Mobile" },
  subject: { k: "subject", bn: "বিষয়", en: "Subject" },
  body: { k: "body", bn: "মূল লেখা", en: "Letter body", long: true },
};

export const TEMPLATES: Template[] = [
  {
    key: "sickLeave",
    bn: "অসুস্থতার জন্য ছুটির আবেদন (শিক্ষার্থী)",
    en: "Sick leave (student)",
    fields: ["head", "school", "place", "name", "class", "section", "roll", "from", "till", "days", "reason"],
    text: {
      bn: {
        to: "বরাবর\n{head}\n{school}\n{place}",
        subject: "অসুস্থতার কারণে ছুটির জন্য আবেদন।",
        greet: "জনাব,",
        body: "বিনীত নিবেদন এই যে, আমি আপনার বিদ্যালয়ের {class} শ্রেণির একজন নিয়মিত শিক্ষার্থী। {reason} এ কারণে আমি {from} থেকে {till} পর্যন্ত মোট {days} দিন বিদ্যালয়ে উপস্থিত হতে পারিনি / পারব না।\n\nঅতএব, মহোদয়ের নিকট বিনীত প্রার্থনা, উক্ত দিনগুলোর ছুটি মঞ্জুর করে বাধিত করবেন।",
        close: "বিনীত নিবেদক\n{name}\nশ্রেণি: {class}, শাখা: {section}\nরোল: {roll}",
      },
      en: {
        to: "To\n{head}\n{school}\n{place}",
        subject: "Application for sick leave.",
        greet: "Sir / Madam,",
        body: "With due respect, I beg to state that I am a regular student of class {class} of your school. {reason} For this reason I could not / will not be able to attend school for {days} days, from {from} to {till}.\n\nI therefore pray and hope that you will kindly grant me leave for these days.",
        close: "Yours obediently,\n{name}\nClass: {class}, Section: {section}\nRoll: {roll}",
      },
    },
  },
  {
    key: "tc",
    bn: "ছাড়পত্র (টিসি) চেয়ে আবেদন",
    en: "Transfer certificate (TC)",
    fields: ["head", "school", "place", "name", "class", "roll", "reason"],
    text: {
      bn: {
        to: "বরাবর\n{head}\n{school}\n{place}",
        subject: "ছাড়পত্রের জন্য আবেদন।",
        greet: "জনাব,",
        body: "বিনীত নিবেদন এই যে, আমি আপনার প্রতিষ্ঠানের {class} শ্রেণির একজন নিয়মিত শিক্ষার্থী, রোল {roll}। {reason} তাই এই প্রতিষ্ঠানে আমার পড়াশোনা চালিয়ে যাওয়া সম্ভব হচ্ছে না।\n\nঅতএব, বিনীত প্রার্থনা, আমাকে একটি ছাড়পত্র প্রদান করে বাধিত করবেন।",
        close: "বিনীত নিবেদক\n{name}\nশ্রেণি: {class}\nরোল: {roll}",
      },
      en: {
        to: "To\n{head}\n{school}\n{place}",
        subject: "Application for a transfer certificate.",
        greet: "Sir / Madam,",
        body: "With due respect, I beg to state that I am a regular student of class {class} of your institution, roll {roll}. {reason} So it is no longer possible for me to continue my studies here.\n\nI therefore pray that you will kindly issue me a transfer certificate.",
        close: "Yours obediently,\n{name}\nClass: {class}\nRoll: {roll}",
      },
    },
  },
  {
    key: "job",
    bn: "চাকরির আবেদনপত্র",
    en: "Job application",
    fields: ["head", "org", "place", "post", "source", "qualification", "name", "address", "phone"],
    text: {
      bn: {
        to: "বরাবর\n{head}\n{org}\n{place}",
        subject: "“{post}” পদে চাকরির জন্য আবেদন।",
        greet: "জনাব,",
        body: "{source} প্রকাশিত বিজ্ঞপ্তির মাধ্যমে জানতে পারলাম যে আপনার প্রতিষ্ঠানে “{post}” পদে লোক নিয়োগ করা হবে। আমি উক্ত পদের একজন প্রার্থী হিসেবে আবেদন করছি।\n\n{qualification}\n\nআমার পূর্ণ জীবনবৃত্তান্ত এই আবেদনের সঙ্গে সংযুক্ত করলাম। অতএব, বিনীত প্রার্থনা, আমাকে উক্ত পদে নিয়োগ দিলে আমি আমার সর্বোচ্চ চেষ্টা দিয়ে দায়িত্ব পালন করব।",
        close: "বিনীত\n{name}\n{address}\nমোবাইল: {phone}",
      },
      en: {
        to: "To\n{head}\n{org}\n{place}",
        subject: "Application for the post of {post}.",
        greet: "Dear Sir / Madam,",
        body: "I came to know from {source} that your organisation is recruiting for the post of {post}. I would like to apply for this post.\n\n{qualification}\n\nMy full CV is attached with this letter. If I am given the opportunity, I will do my very best to carry out my duties.",
        close: "Yours sincerely,\n{name}\n{address}\nMobile: {phone}",
      },
    },
  },
  {
    key: "officeLeave",
    bn: "অফিসে ছুটির আবেদন",
    en: "Leave from work",
    fields: ["head", "org", "place", "name", "designation", "from", "till", "days", "reason"],
    text: {
      bn: {
        to: "বরাবর\n{head}\n{org}\n{place}",
        subject: "{days} দিনের ছুটির জন্য আবেদন।",
        greet: "জনাব,",
        body: "বিনীত নিবেদন এই যে, আমি এই প্রতিষ্ঠানে {designation} পদে কর্মরত আছি। {reason} এ কারণে আমার {from} থেকে {till} পর্যন্ত মোট {days} দিনের ছুটি প্রয়োজন। আমার অনুপস্থিতিতে দায়িত্বগুলো যেন ঠিকমতো চলে, সে ব্যবস্থা আমি করে যাব।\n\nঅতএব, বিনীত প্রার্থনা, উক্ত দিনগুলোর ছুটি মঞ্জুর করে বাধিত করবেন।",
        close: "বিনীত\n{name}\n{designation}",
      },
      en: {
        to: "To\n{head}\n{org}\n{place}",
        subject: "Application for {days} days' leave.",
        greet: "Dear Sir / Madam,",
        body: "I am working in this organisation as {designation}. {reason} For this reason I need leave for {days} days, from {from} to {till}. I will make sure my work is looked after while I am away.\n\nI therefore request you to kindly grant me leave for these days.",
        close: "Yours sincerely,\n{name}\n{designation}",
      },
    },
  },
  {
    key: "blank",
    bn: "নিজের মতো লিখুন",
    en: "Write your own",
    fields: ["head", "org", "place", "subject", "body", "name", "address", "phone"],
    text: {
      bn: { to: "বরাবর\n{head}\n{org}\n{place}", subject: "{subject}", greet: "জনাব,", body: "{body}", close: "বিনীত\n{name}\n{address}\n{phone}" },
      en: { to: "To\n{head}\n{org}\n{place}", subject: "{subject}", greet: "Dear Sir / Madam,", body: "{body}", close: "Yours sincerely,\n{name}\n{address}\n{phone}" },
    },
  },
];

export const BLANK = "……………";
const LABELS = { bn: { date: "তারিখ", subject: "বিষয়" }, en: { date: "Date", subject: "Subject" } } as const;

/** Put the user's words into the blanks; an empty blank shows as a dotted gap. */
export function fill(text: string, values: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => values[k]?.trim() || BLANK);
}

/** Drop lines that are only a blank (an optional section or address left empty). */
const tidy = (s: string) =>
  s
    .replace(/,\s*[^,:\n]+:\s*……………/g, "") // "Class: 8, Section: ……" → "Class: 8"
    .split("\n")
    .filter((l) => l.trim() !== BLANK && !/^[^:]+:\s*……………$/.test(l.trim()))
    .join("\n");

export type Letter = { date: string; dateLabel: string; to: string; subjectLabel: string; subject: string; greet: string; body: string[]; close: string };

export function buildLetter(tpl: Template, lang: LetterLang, values: Record<string, string>, date: string): Letter {
  const p = tpl.text[lang];
  return {
    date,
    dateLabel: LABELS[lang].date,
    to: tidy(fill(p.to, values)),
    subjectLabel: LABELS[lang].subject,
    subject: fill(p.subject, values),
    greet: p.greet,
    body: fill(p.body, values)
      .split(/\n{2,}/)
      .map((x) => x.trim())
      .filter(Boolean),
    close: tidy(fill(p.close, values)),
  };
}

/** The whole letter as plain text, for copying into an e-mail or a word processor. */
export function letterText(l: Letter): string {
  return [`${l.dateLabel}: ${l.date}`, l.to, `${l.subjectLabel}: ${l.subject}`, l.greet, ...l.body, l.close].join("\n\n");
}

/** Read the saved state safely. */
export function parseSaved(raw: unknown): { tpl: string; lang: LetterLang; values: Record<string, string> } {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const v = o.values && typeof o.values === "object" ? (o.values as Record<string, unknown>) : {};
  const values: Record<string, string> = {};
  for (const k of Object.keys(FIELDS)) if (typeof v[k] === "string") values[k] = (v[k] as string).slice(0, 3000);
  return {
    tpl: TEMPLATES.some((t) => t.key === o.tpl) ? (o.tpl as string) : TEMPLATES[0].key,
    lang: o.lang === "en" ? "en" : "bn",
    values,
  };
}
