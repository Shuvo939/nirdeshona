/*
 * Topics found in a post's own words, so questions and posts without a group or tags still have
 * topics to learn from and rank by (Quora-style: nobody picks a category). The vocabulary is the
 * site's own subjects (from the syllabus, so new subjects work by themselves) plus exam levels and
 * a few everyday synonyms. Pure: lib/feed/topics.ts loads the subjects; this matches.
 *
 * Keys: "sub:<subject slug>" and "lvl:<ssc | hsc | admission | job>".
 */

export type Vocab = { key: string; terms: string[] }[];

/** Exam levels and how people write them. */
export const LEVEL_TERMS: Vocab = [
  { key: "lvl:ssc", terms: ["এসএসসি", "ssc", "নবম", "দশম", "class 9", "class 10", "class-9", "class-10", "মাধ্যমিক"] },
  { key: "lvl:hsc", terms: ["এইচএসসি", "hsc", "একাদশ", "দ্বাদশ", "class 11", "class 12", "উচ্চ মাধ্যমিক", "ইন্টার"] },
  { key: "lvl:admission", terms: ["ভর্তি", "admission", "বিশ্ববিদ্যালয়", "মেডিকেল", "বুয়েট", "ঢাবি", "গুচ্ছ", "university"] },
  { key: "lvl:job", terms: ["বিসিএস", "bcs", "চাকরি", "job", "ব্যাংক", "bank", "প্রাইমারি", "নিয়োগ"] },
];

/**
 * Themes of the blog (their keys are its categories), so a group post about scholarships and the
 * blog's posts on studying abroad count as one interest.
 */
export const THEME_TERMS: Vocab = [
  { key: "technology", terms: ["প্রযুক্তি", "মোবাইল", "স্মার্টফোন", "ইন্টারনেট", "সফটওয়্যার", "technology", "software"] },
  { key: "ai", terms: ["এআই", "কৃত্রিম বুদ্ধিমত্তা", "চ্যাটজিপিটি", "ai", "chatgpt"] },
  { key: "career", terms: ["ক্যারিয়ার", "সিভি", "ইন্টারভিউ", "career", "cv", "resume", "interview"] },
  { key: "skills", terms: ["দক্ষতা", "ফ্রিল্যান্স", "আউটসোর্সিং", "freelancing", "skill", "skills"] },
  { key: "study-abroad", terms: ["স্কলারশিপ", "উচ্চশিক্ষা", "ভিসা", "আইইএলটিএস", "scholarship", "ielts", "visa", "study abroad"] },
  { key: "inspiration", terms: ["অনুপ্রেরণা", "মোটিভেশন", "motivation", "inspiration"] },
  { key: "nutrition", terms: ["পুষ্টি", "ডায়েট", "nutrition", "diet"] },
  { key: "fitness", terms: ["ব্যায়াম", "ফিটনেস", "fitness", "exercise", "gym"] },
  { key: "land", terms: ["জমি", "দলিল", "খতিয়ান", "নামজারি"] },
];
const THEMES = new Set(THEME_TERMS.map((t) => t.key));

/** Everyday words for subjects whose syllabus name people rarely type. */
export const SYNONYMS: Record<string, string[]> = {
  math: ["অঙ্ক", "অংক", "গণিত", "math", "maths", "ক্যালকুলাস", "বীজগণিত", "জ্যামিতি", "ত্রিকোণমিতি"],
  physics: ["পদার্থ", "physics", "নিউটন", "ত্বরণ"],
  chemistry: ["রসায়ন", "chemistry", "বিক্রিয়া", "মৌল"],
  biology: ["জীববিজ্ঞান", "biology", "কোষ", "উদ্ভিদ", "প্রাণী"],
  english: ["ইংরেজি", "english", "grammar", "গ্রামার", "vocabulary", "essay"],
  bangla: ["বাংলা", "ব্যাকরণ", "সাহিত্য", "কবিতা"],
  ict: ["আইসিটি", "ict", "প্রোগ্রামিং", "programming", "কম্পিউটার", "সি প্রোগ্রাম", "html"],
  gk: ["সাধারণ জ্ঞান", "gk", "general knowledge", "সাম্প্রতিক"],
  history: ["ইতিহাস", "history"],
};

/** The full vocabulary from the subjects the site has (slug + names), levels and synonyms. */
export function buildVocab(subjects: { slug: string; nameBn: string; nameEn: string }[]): Vocab {
  const by = new Map<string, Set<string>>();
  const add = (slug: string, term: string) => {
    const t = term.trim().toLowerCase();
    if (t.length < 2) return;
    (by.get(slug) ?? by.set(slug, new Set()).get(slug)!).add(t);
  };
  for (const s of subjects) {
    // "gk8" and friends are the same subject for a reader.
    const slug = s.slug.replace(/\d+$/, "");
    add(slug, s.nameBn.replace(/\s*[০-৯0-9]+$/, ""));
    add(slug, s.nameEn.replace(/\s*\d+$/, ""));
  }
  for (const [slug, terms] of Object.entries(SYNONYMS)) if (by.has(slug)) terms.forEach((t) => add(slug, t));
  return [...[...by].map(([slug, terms]) => ({ key: `sub:${slug}`, terms: [...terms] })), ...LEVEL_TERMS, ...THEME_TERMS];
}

/** Exam levels among topics ("lvl:hsc" → "hsc"): whom a post is written for. */
export const levelsOf = (topics: string[]): string[] => topics.filter((t) => t.startsWith("lvl:")).map((t) => t.slice(4));

const isWordChar = (c: string | undefined) => !!c && /[\p{L}\p{N}\p{M}]/u.test(c);

/** Topics whose words appear in the text (whole words; the title counts double). At most four, and two themes. */
export function autoTopics(text: string, vocab: Vocab, title = ""): string[] {
  const hay = ` ${title.toLowerCase()} ${title.toLowerCase()} ${text.toLowerCase()} `;
  const hits: { key: string; n: number }[] = [];
  for (const v of vocab) {
    let n = 0;
    for (const t of v.terms) {
      let i = hay.indexOf(t);
      while (i !== -1 && n < 6) {
        // A whole word on the Latin side; Bangla words may carry endings (গণিতের, অঙ্কে), so only the start must be clean.
        const latin = /^[a-z0-9 ]+$/.test(t);
        if (!isWordChar(hay[i - 1]) && (!latin || !isWordChar(hay[i + t.length]))) n++;
        i = hay.indexOf(t, i + t.length);
      }
    }
    if (n) hits.push({ key: v.key, n });
  }
  hits.sort((a, b) => b.n - a.n);
  return [...hits.filter((h) => !THEMES.has(h.key)).slice(0, 4), ...hits.filter((h) => THEMES.has(h.key)).slice(0, 2)].map((h) => h.key);
}

/** The topics of a post: those its words name; only when they name none, the one it is nearest to in meaning. */
export function topicsOfText(text: string, vocab: Vocab, title: string, nearest?: string): string[] {
  const found = autoTopics(text, vocab, title);
  return found.length || !nearest ? found : [nearest];
}
