/* The HSC ICT course model. Lessons are written in code (content/ch*.ts) so they are reviewed in PRs. */

export type LabId = "number" | "arith" | "encoding" | "gates" | "circuit" | "boolean" | "network" | "subnet" | "transfer" | "web" | "sql" | "c" | "python" | "trace" | "flowchart" | "cipher" | "dbdesign";
export type CodeLang = "c" | "python" | "web" | "sql";

export type Block =
  | { t: "md"; md: string }
  | { t: "note" | "tip" | "warn"; md: string }
  /** An interactive lab inside the lesson; `props` preset it (e.g. a starting circuit or query). */
  | { t: "lab"; lab: LabId; props?: Record<string, unknown>; caption?: string }
  /** Runnable code the student can change and run right there. */
  | { t: "code"; lang: CodeLang; code: string; input?: string; caption?: string }
  /** Click-to-open steps (a worked example). */
  | { t: "steps"; title: string; items: { title: string; md: string }[] }
  | { t: "compare"; left: { title: string; md: string }; right: { title: string; md: string } }
  /** A table written as rows (first row = header). */
  | { t: "table"; rows: string[][]; caption?: string }
  /** The three levels of a concept: basic idea, detail, practical use. */
  | { t: "levels"; basic: string; detail: string; practice: string };

export type Check = { q: string; options: [string, string, string, string]; a: 0 | 1 | 2 | 3; why: string };

export type Lesson = {
  slug: string;
  title: string;
  /** The English term(s) beside the Bangla. */
  en: string;
  minutes: number;
  level: 1 | 2 | 3;
  objectives: string[];
  /** Lessons to read first ("ch3/number-basics"). */
  prereq?: string[];
  blocks: Block[];
  mistakes?: string[];
  task?: { title: string; md: string; lab?: LabId };
  checks: Check[];
  /** Outside the HSC textbook — extra knowledge, marked as such. */
  extra?: boolean;
};

export type Chapter = {
  n: 1 | 2 | 3 | 4 | 5 | 6;
  slug: string;
  title: string;
  en: string;
  blurb: string;
  intro: string;
  objectives: string[];
  labs: LabId[];
  lessons: Lesson[];
  /** Creative-question (CQ) practice: a stem and the four parts (ক–ঘ). */
  cq?: { stem: string; parts: [string, string, string, string] }[];
};

export type Challenge = {
  key: string;
  chapter: number;
  lang: "c" | "python" | "sql";
  level: 1 | 2 | 3;
  title: string;
  md: string;
  starter: string;
  /** Example tests (shown) — the student's output must match `out`, ignoring trailing spaces. */
  tests: { input: string; out: string }[];
  hints: string[];
  explain: string;
  /** SQL: tables to create first. */
  setup?: string;
};
