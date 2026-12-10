/* Usual GPA subjects by exam and group (Bangladesh boards). A starting point only: every row stays editable. */
type S = [bn: string, en: string];
export type SubjectPreset = { id: string; bn: string; en: string; subjects: S[]; optional: S };

const common: S[] = [
  ["বাংলা", "Bangla"],
  ["ইংরেজি", "English"],
];
const ict: S = ["তথ্য ও যোগাযোগ প্রযুক্তি", "ICT"];
const religion: S = ["ধর্ম ও নৈতিক শিক্ষা", "Religion & moral education"];

export const SUBJECT_PRESETS: SubjectPreset[] = [
  {
    id: "ssc-sci",
    bn: "SSC বিজ্ঞান",
    en: "SSC Science",
    subjects: [...common, ["গণিত", "Mathematics"], religion, ict, ["বাংলাদেশ ও বিশ্বপরিচয়", "Bangladesh & Global Studies"], ["পদার্থবিজ্ঞান", "Physics"], ["রসায়ন", "Chemistry"], ["জীববিজ্ঞান", "Biology"]],
    optional: ["উচ্চতর গণিত", "Higher Mathematics"],
  },
  {
    id: "ssc-hum",
    bn: "SSC মানবিক",
    en: "SSC Humanities",
    subjects: [...common, ["গণিত", "Mathematics"], religion, ict, ["বিজ্ঞান", "Science"], ["ভূগোল ও পরিবেশ", "Geography & Environment"], ["বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা", "History of Bangladesh & World Civilisation"], ["পৌরনীতি ও নাগরিকতা", "Civics & Citizenship"]],
    optional: ["অর্থনীতি", "Economics"],
  },
  {
    id: "ssc-bus",
    bn: "SSC ব্যবসায় শিক্ষা",
    en: "SSC Business Studies",
    subjects: [...common, ["গণিত", "Mathematics"], religion, ict, ["বিজ্ঞান", "Science"], ["বাংলাদেশ ও বিশ্বপরিচয়", "Bangladesh & Global Studies"], ["হিসাববিজ্ঞান", "Accounting"], ["ফিন্যান্স ও ব্যাংকিং", "Finance & Banking"], ["ব্যবসায় উদ্যোগ", "Business Entrepreneurship"]],
    optional: ["কৃষিশিক্ষা", "Agriculture Studies"],
  },
  {
    id: "hsc-sci",
    bn: "HSC বিজ্ঞান",
    en: "HSC Science",
    subjects: [...common, ict, ["পদার্থবিজ্ঞান", "Physics"], ["রসায়ন", "Chemistry"], ["জীববিজ্ঞান", "Biology"]],
    optional: ["উচ্চতর গণিত", "Higher Mathematics"],
  },
  {
    id: "hsc-hum",
    bn: "HSC মানবিক",
    en: "HSC Humanities",
    subjects: [...common, ict, ["ইতিহাস", "History"], ["পৌরনীতি ও সুশাসন", "Civics & Good Governance"], ["অর্থনীতি", "Economics"]],
    optional: ["ভূগোল", "Geography"],
  },
  {
    id: "hsc-bus",
    bn: "HSC ব্যবসায় শিক্ষা",
    en: "HSC Business Studies",
    subjects: [...common, ict, ["হিসাববিজ্ঞান", "Accounting"], ["ব্যবসায় সংগঠন ও ব্যবস্থাপনা", "Business Organisation & Management"], ["ফিন্যান্স, ব্যাংকিং ও বীমা", "Finance, Banking & Insurance"]],
    optional: ["উৎপাদন ব্যবস্থাপনা ও বিপণন", "Production Management & Marketing"],
  },
];
