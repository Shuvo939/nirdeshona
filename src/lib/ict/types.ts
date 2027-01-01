import type { Question } from "./questions";

/* The HSC ICT course model. Lessons are written in code (content/ch*.ts) so they are reviewed in PRs. */

export type LabId = "number" | "arith" | "encoding" | "gates" | "circuit" | "boolean" | "network" | "subnet" | "transfer" | "web" | "sql" | "c" | "python" | "trace" | "flowchart" | "cipher" | "dbdesign" | "order" | "verb" | "article" | "preposition" | "sentence" | "tense" | "change" | "narration" | "link" | "modifier" | "connector" | "vocab" | "words" | "marks" | "shorten" | "flow" | "gap" | "graph" | "plot" | "bookwords";
export type CodeLang = "c" | "python" | "web" | "sql";

/** `beyond`: this part is outside the syllabus (content/beyond.ts) and is marked so. */
export type Block = BlockKind & { beyond?: boolean };

type BlockKind =
  | { t: "md"; md: string }
  | { t: "note" | "tip" | "warn"; md: string }
  /** An interactive lab inside the lesson; `props` preset it (e.g. a starting circuit or query). */
  | { t: "lab"; lab: LabId; props?: Record<string, unknown>; caption?: string }
  /** Runnable code the student can change and run right there. */
  | { t: "code"; lang: CodeLang; code: string; input?: string; caption?: string }
  /** Click-to-open steps (a worked example). */
  | { t: "steps"; title: string; items: { title: string; md: string }[] }
  | { t: "compare"; left: { title: string; md: string }; right: { title: string; md: string }; /** Under each side: what it means, in plain words. */ why?: string[] }
  /** A table written as rows (first row = header). */
  | { t: "table"; rows: string[][]; caption?: string; /** Under each body row: what it means, in plain words (content/plain). */ why?: string[] }
  /** The three levels of a concept: basic idea, detail, practical use. */
  | { t: "levels"; basic: string; detail: string; practice: string }
  /** A term and what it means (the textbook definition). */
  | { t: "def"; term: string; en?: string; md: string }
  /** The points to remember, as a checklist card. */
  | { t: "keys"; title?: string; items: string[] }
  /** A formula or rule in a box, with what each part means. */
  | { t: "formula"; /** Words, not maths: a long one breaks into lines instead of sliding. */ wrap?: boolean; title: string; expr: string; parts?: [string, string][]; md?: string }
  /** A process as connected steps (left to right on computers, top to bottom on phones). */
  | { t: "flow"; title?: string; steps: { title: string; md?: string }[]; /** Under each step: what happens there, in plain words. */ why?: string[] }
  /** The same idea seen several ways, one tab each. */
  | { t: "tabs"; tabs: { title: string; md: string }[] }
  /** Think first: a question, the answer behind a button. */
  | { t: "reveal"; q: string; a: string }
  /** A grid of short concept cards. */
  | { t: "cards"; title?: string; items: { title: string; md: string; tag?: string }[] }
  /** A worked example: given, steps, answer. */
  | { t: "example"; title: string; given: string; steps: string[]; answer: string }
  /** Events in time order. */
  | { t: "timeline"; title?: string; items: { when: string; what: string }[] }
  /** A memory aid. */
  | { t: "memory"; md: string }
  /** One practice question inside the text (checked at once, not saved). */
  | { t: "q"; q: Question }
  /** A drawn diagram from the figure set (components/ict/figures). */
  | { t: "figure"; fig: string; caption?: string; props?: Record<string, unknown> }
  /** Illustrated pictures of the real things the text names (components/ict/pictures). */
  /** Short cuts and tips for solving or remembering. */
  | { t: "tricks"; items: string[] }
  /** How the board asks it: what comes, and how to write it for full marks. */
  | { t: "exam"; items: string[] }
  /** Written questions with answers at the length the marks ask for. */
  | { t: "written"; title?: string; items: { q: string; a: string; m?: 1 | 2 | 3 | 4; /** What kind it is, when it is none of the four of the ICT paper ("ছোট প্রশ্ন, ২ নম্বর"). */ tag?: string }[] }
  /** Words of a text, each heard, explained and used: a few open at a time. */
  | { t: "words"; title?: string; items: Word[] }
  /** A text to read, in English; `note` says whose it is. */
  | { t: "passage"; title: string; paras: string[]; note?: string }
  | { t: "pics"; title?: string; items: { pic: string; label: string; sub?: string }[] };

/** `say`: how it sounds, in Bangla letters; `bn`: what it means in this text; `eg`: a sentence of our own. */
export type Word = { w: string; pos: string; say: string; bn: string; syn?: string; ant?: string; eg: string };

/** A real board MCQ; `from` is the paper as shown ("ঢাকা বোর্ড ২০১৯"). */
export type BoardQ = { q: string; options: string[]; a: number; why: string; from: string[] };

/** A four-option MCQ (the first kind lessons had); any Question kind can be a check now. */
export type Check = { q: string; options: [string, string, string, string]; a: 0 | 1 | 2 | 3; why: string };

export type Lesson = {
  slug: string;
  /** The course row this lesson keeps from an earlier version (its old slug): progress stays, the old address redirects here. */
  row?: string;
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
  checks: Question[];
  /** Outside the HSC textbook — extra knowledge, marked as such. */
  extra?: boolean;
};

/** A creative question; `board` only on real past-paper questions. Stem and answers are Markdown with $maths$. */
export type Cq = { stem: string; parts: [string, string, string, string]; answers?: [string, string, string, string]; board?: { name: string; year: number } };
export type ShortQ = { q: string; a: string; level: 1 | 2 };

export type Chapter = {
  n: number;
  slug: string;
  title: string;
  en: string;
  blurb: string;
  intro: string;
  objectives: string[];
  labs: LabId[];
  lessons: Lesson[];
  /** Creative-question (CQ) practice: a stem, the four parts (ক–ঘ) and, ideally, a model answer for each. */
  cq?: Cq[];
  /** Short questions with answers: জ্ঞানমূলক (1 mark) and অনুধাবনমূলক (2 marks). */
  short?: ShortQ[];
};

/** One thing an HTML page must have: the tag (a CSS selector), how many, what it says and its attributes (patterns). */
export type WebCheck = {
  /** Said to the learner. */
  say: string;
  sel: string;
  /** Exactly so many, all of them fitting; without it one that fits is enough. */
  n?: number;
  text?: string;
  /** The HTML inside, without spaces. */
  html?: string;
  attr?: Record<string, string>;
  /** This attribute must be the same on all of them. */
  same?: string;
};

export type Challenge = {
  key: string;
  chapter: number;
  lang: "c" | "python" | "sql" | "web";
  level: 1 | 2 | 3;
  title: string;
  md: string;
  starter: string;
  /**
   * Example tests (shown): the student's output must match `out`, ignoring trailing spaces. SQL has one: `out` is a right
   * query, whose rows must come out too; `input` is the query that shows the table after an INSERT, UPDATE, DELETE or CREATE.
   */
  tests: { input: string; out: string }[];
  hints: string[];
  explain: string;
  /** A right answer, shown after a try or when asked for; run by the tests. */
  solution: string;
  /** HTML: what the page must have. */
  checks?: WebCheck[];
  /** SQL: tables to create first. */
  setup?: string;
};
