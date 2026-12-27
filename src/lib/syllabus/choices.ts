/*
 * The subjects two students of the same class and group may not share. SSC and HSC students choose some of
 * their subjects (a humanities student may take economics and not civics; the fourth subject differs too), so
 * the class and group alone can't say what is theirs. Kept in code, not read from the subject rows: the
 * question must be complete even before a subject has any questions. Slugs match the rows' when those exist.
 */
import { GROUP_LEVELS, GROUPS, sameSubject, subjectForGroup, type Group } from "./groups";

export type SubjectName = { slug: string; bn: string; en: string };

const N: Record<string, [string, string]> = {
  bangla: ["বাংলা", "Bangla"],
  english: ["ইংরেজি", "English"],
  math: ["গণিত", "Mathematics"],
  ict: ["তথ্য ও যোগাযোগ প্রযুক্তি", "ICT"],
  religion: ["ধর্ম ও নৈতিক শিক্ষা", "Religion and moral education"],
  bgs: ["বাংলাদেশ ও বিশ্বপরিচয়", "Bangladesh and global studies"],
  science: ["বিজ্ঞান", "Science"],
  physics: ["পদার্থবিজ্ঞান", "Physics"],
  chemistry: ["রসায়ন", "Chemistry"],
  biology: ["জীববিজ্ঞান", "Biology"],
  "higher-math": ["উচ্চতর গণিত", "Higher mathematics"],
  statistics: ["পরিসংখ্যান", "Statistics"],
  accounting: ["হিসাববিজ্ঞান", "Accounting"],
  finance: ["ফিন্যান্স ও ব্যাংকিং", "Finance and banking"],
  business: ["ব্যবসায় উদ্যোগ", "Business entrepreneurship"],
  management: ["ব্যবসায় সংগঠন ও ব্যবস্থাপনা", "Business organisation and management"],
  marketing: ["উৎপাদন ব্যবস্থাপনা ও বিপণন", "Production management and marketing"],
  economics: ["অর্থনীতি", "Economics"],
  civics: ["পৌরনীতি", "Civics"],
  history: ["ইতিহাস", "History"],
  geography: ["ভূগোল", "Geography"],
  "islamic-history": ["ইসলামের ইতিহাস ও সংস্কৃতি", "Islamic history and culture"],
  "islamic-studies": ["ইসলাম শিক্ষা", "Islamic studies"],
  logic: ["যুক্তিবিদ্যা", "Logic"],
  sociology: ["সমাজবিজ্ঞান", "Sociology"],
  "social-work": ["সমাজকর্ম", "Social work"],
  psychology: ["মনোবিজ্ঞান", "Psychology"],
  agriculture: ["কৃষিশিক্ষা", "Agriculture"],
  "home-science": ["গার্হস্থ্য বিজ্ঞান", "Home science"],
};

type Plan = { all: string[]; choose: string[] };
const SSC_ALL = ["bangla", "english", "math", "ict", "religion"];
const HSC_ALL = ["bangla", "english", "ict"];
const PLANS: Record<"ssc" | "hsc", Record<Group, Plan>> = {
  ssc: {
    science: { all: [...SSC_ALL, "bgs", "physics", "chemistry"], choose: ["biology", "higher-math", "agriculture", "home-science"] },
    commerce: { all: [...SSC_ALL, "science", "accounting", "finance", "business"], choose: ["economics", "geography", "civics", "agriculture", "home-science"] },
    humanities: { all: [...SSC_ALL, "science"], choose: ["history", "geography", "civics", "economics", "agriculture", "home-science"] },
  },
  hsc: {
    science: { all: [...HSC_ALL, "physics", "chemistry"], choose: ["biology", "higher-math", "statistics", "psychology", "geography", "agriculture", "home-science"] },
    commerce: { all: [...HSC_ALL, "accounting", "management"], choose: ["finance", "marketing", "economics", "statistics", "geography", "agriculture", "home-science"] },
    humanities: {
      all: HSC_ALL,
      choose: ["economics", "civics", "history", "islamic-history", "islamic-studies", "logic", "sociology", "social-work", "geography", "psychology", "statistics", "agriculture", "home-science"],
    },
  },
};

const isGroup = (g: string | null | undefined): g is Group => !!g && (GROUPS as readonly string[]).includes(g);

function planOf(level: string | null | undefined, group: string | null | undefined): Plan | null {
  if (!level || !isGroup(group) || !GROUP_LEVELS.test(level)) return null;
  return PLANS[/^(hsc|class-1[12])/.test(level) ? "hsc" : "ssc"][group];
}

const named = (slug: string): SubjectName => ({ slug, bn: N[slug][0], en: N[slug][1] });

/** What everyone in this class and group takes, and what each student chooses. Null: nothing to choose here. */
export function subjectChoices(level: string | null | undefined, group: string | null | undefined): { all: SubjectName[]; choose: SubjectName[] } | null {
  const p = planOf(level, group);
  return p && { all: p.all.map(named), choose: p.choose.map(named) };
}

export type Studies = { level: string | null; group: string | null; subjects?: string[] | null };

/** The chosen ones among what this class and group choose from. */
export function chosenSubjects(s: Studies): string[] {
  const p = planOf(s.level, s.group);
  return p ? (s.subjects ?? []).filter((x) => p.choose.includes(x)) : [];
}

/** True for a student whose class and group leave subjects to choose and who hasn't said which. */
export const needsSubjects = (s: Studies): boolean => !!planOf(s.level, s.group) && chosenSubjects(s).length === 0;

/**
 * Is this subject theirs? Every list made for a member goes through here. `levelSlug`: the level of the thing
 * listed; the choices only apply to their own class.
 */
export function takesSubject(slug: string | null | undefined, s: Studies, levelSlug: string | null | undefined = s.level): boolean {
  if (!slug) return true;
  const mine = levelSlug === s.level ? chosenSubjects(s) : [];
  if (!mine.length) return subjectForGroup(slug, s.group, levelSlug);
  if (mine.some((x) => sameSubject(slug, x))) return true;
  const p = planOf(s.level, s.group)!;
  if (p.all.some((x) => sameSubject(slug, x))) return true;
  return !p.choose.some((x) => sameSubject(slug, x)) && subjectForGroup(slug, s.group, levelSlug);
}

/** The usual order of a class's subjects: Bangla, English and the other common ones, then the group's. */
const ORDER = ["bangla", "english", "math", "ict", "science", "bgs", "religion", "gk"];
export function subjectOrder(slug: string | null | undefined): number {
  const i = slug ? ORDER.findIndex((x) => sameSubject(slug, x)) : -1;
  return i < 0 ? ORDER.length : i;
}
