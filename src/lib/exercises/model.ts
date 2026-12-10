/*
 * Interactive exercises (H5P-style blocks). Pure types — shared by the server, the admin
 * editor preview and the blocks in the browser.
 *
 *   data      the full definition, answers included (parsed from the author's source text)
 *   view      what a reader may see before answering (no answers); `toView` in view.ts
 *   response  what the reader did
 *   result    score + per-item marks + solution; `check` in check.ts
 *
 * Practice blocks receive `data` and check in the browser (instant, no server CPU).
 * Assessed blocks receive only `view`; the browser posts the response and the server checks.
 */

export const KINDS = [
  "choice",
  "true_false",
  "blanks",
  "drag_words",
  "mark_words",
  "matching",
  "ordering",
  "grouping",
  "short_answer",
  "numeric",
  "summary",
  "flashcards",
  "memory",
  "write_compare",
  "set",
  "timeline",
  "hotspot",
  "labelling",
  "video",
] as const;
export type Kind = (typeof KINDS)[number];

/** Kinds whose answer can be judged by the server. The rest are self-study tools. */
export const ASSESSABLE: ReadonlySet<Kind> = new Set<Kind>([
  "choice",
  "true_false",
  "blanks",
  "drag_words",
  "mark_words",
  "matching",
  "ordering",
  "grouping",
  "short_answer",
  "numeric",
  "set",
  "hotspot",
  "labelling",
  "video",
]);

/** Kinds allowed inside a question set. */
export const SET_CHILD_KINDS = ["choice", "true_false", "blanks", "drag_words", "mark_words", "matching", "ordering", "grouping", "short_answer", "numeric"] as const;
export type ChildKind = (typeof SET_CHILD_KINDS)[number];

/**
 * check   — answer, then press "check"
 * instant — feedback the moment an option is picked (choice / true-false; others behave like check)
 * reveal  — no scoring: "show answer" only
 * open    — answers shown directly (study mode)
 */
export const FEEDBACK = ["check", "instant", "reveal", "open"] as const;
export type Feedback = (typeof FEEDBACK)[number];

export type Settings = {
  mode: "practice" | "assessed";
  feedback: Feedback;
  retry: boolean;
  showSolution: boolean;
  shuffle: boolean;
  /** 0 = unlimited */
  attempts: number;
  passPercent: number;
  caseSensitive: boolean;
  /** Accept one typo in typed answers of 5+ letters. */
  typoTolerance: boolean;
  /** Question sets: check everything at the end instead of after each question. */
  checkAtEnd: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  mode: "practice",
  feedback: "check",
  retry: true,
  showSolution: true,
  shuffle: true,
  attempts: 0,
  passPercent: 60,
  caseSensitive: false,
  typoTolerance: false,
  checkAtEnd: false,
};

/* ------------------------------------------------------------------ data */

export type ChoiceData = { question: string; options: { id: string; text: string; correct: boolean; tip?: string }[]; multiple: boolean };
export type TrueFalseData = { statement: string; answer: boolean };
/** Text split into plain strings and blanks. */
export type Segment = string | { blank: string };
/** A blank with distractors is a dropdown; without, the reader types. */
export type BlanksData = { segments: Segment[]; blanks: { id: string; accepted: string[]; distractors: string[] }[] };
export type DragWordsData = { segments: Segment[]; blanks: { id: string; answer: string }[]; extras: string[] };
export type MarkWordsData = { tokens: { id: string; text: string; correct: boolean }[]; prompt: string };
export type MatchingData = { prompt: string; pairs: { id: string; left: string; right: string }[]; extras: string[] };
export type OrderingData = { prompt: string; items: string[] };
export type GroupingData = { prompt: string; groups: { name: string; items: string[] }[] };
export type ShortAnswerData = { question: string; accepted: string[] };
export type NumericData = { question: string; value: number; tolerance: number; units: string[] };
export type SummaryData = { prompt: string; steps: { correct: string; wrong: string[] }[] };
export type FlashcardsData = { cards: { front: string; back: string }[] };
export type MemoryData = { pairs: { a: string; b: string }[] };
export type WriteCompareData = { prompt: string; model: string; keywords: string[] };
export type SetData = { items: ChildData[] };
/** Interactive video: a YouTube id and questions that pause the video at `at[i]` seconds (ascending). */
export type VideoData = { youtube: string; at: number[]; items: ChildData[] };
export type TimelineData = { prompt: string; events: { date: string; title: string; text: string }[] };
/** Areas in percent of the image (0–100), so they work at any size. */
export type Area = { x: number; y: number; w: number; h: number };
export type HotspotData = { image: string; question: string; spots: (Area & { id: string; label: string; correct: boolean; tip?: string })[] };
export type LabellingData = { image: string; prompt: string; points: { id: string; x: number; y: number; label: string }[]; extras: string[] };

export type DataOf = {
  choice: ChoiceData;
  true_false: TrueFalseData;
  blanks: BlanksData;
  drag_words: DragWordsData;
  mark_words: MarkWordsData;
  matching: MatchingData;
  ordering: OrderingData;
  grouping: GroupingData;
  short_answer: ShortAnswerData;
  numeric: NumericData;
  summary: SummaryData;
  flashcards: FlashcardsData;
  memory: MemoryData;
  write_compare: WriteCompareData;
  set: SetData;
  timeline: TimelineData;
  hotspot: HotspotData;
  labelling: LabellingData;
  video: VideoData;
};
export type AnyData = { [K in Kind]: { kind: K; data: DataOf[K] } }[Kind];
export type ChildData = { [K in ChildKind]: { kind: K; data: DataOf[K] } }[ChildKind];

/* ------------------------------------------------------------------ view (no answers) */

export type ViewOf = {
  choice: { question: string; options: { id: string; text: string }[]; multiple: boolean };
  true_false: { statement: string };
  blanks: { segments: Segment[]; choices: Record<string, string[]> };
  drag_words: { segments: Segment[]; bank: string[] };
  mark_words: { prompt: string; tokens: { id: string; text: string }[] };
  matching: { prompt: string; lefts: { id: string; text: string }[]; rights: string[] };
  ordering: { prompt: string; items: string[] };
  grouping: { prompt: string; groups: string[]; items: string[] };
  short_answer: { question: string };
  numeric: { question: string; units: string[] };
  summary: { prompt: string; steps: string[][] };
  flashcards: FlashcardsData;
  memory: { cards: { id: string; text: string; pair: number }[] };
  write_compare: { prompt: string; keywordCount: number };
  set: { items: ChildView[] };
  video: { youtube: string; at: number[]; items: ChildView[] };
  timeline: TimelineData;
  hotspot: { image: string; question: string };
  labelling: { image: string; prompt: string; points: { id: string; x: number; y: number }[]; labels: string[] };
};
export type AnyView = { [K in Kind]: { kind: K; view: ViewOf[K] } }[Kind];
export type ChildView = { [K in ChildKind]: { kind: K; view: ViewOf[K] } }[ChildKind];

/* ------------------------------------------------------------------ responses */

export type ResponseOf = {
  choice: { ids: string[] };
  true_false: { value: boolean | null };
  blanks: { values: Record<string, string> };
  drag_words: { values: Record<string, string> };
  mark_words: { ids: string[] };
  matching: { pairs: Record<string, string> };
  ordering: { order: string[] };
  grouping: { placement: Record<string, number> };
  short_answer: { text: string };
  numeric: { text: string };
  summary: { firstTry: boolean[] };
  flashcards: { known: number };
  memory: { moves: number };
  write_compare: { text: string; self: number };
  set: { answers: (unknown | null)[] };
  video: { answers: (unknown | null)[] };
  timeline: { seen: boolean };
  hotspot: { x: number; y: number } | null;
  labelling: { values: Record<string, string> };
};

/* ------------------------------------------------------------------ results */

export type Result = {
  score: number;
  max: number;
  correct: boolean;
  /** item id / text / index → right or wrong (what the block colours) */
  marks: Record<string, boolean>;
  /** kind-specific correct answer, shown on "show solution" */
  solution?: unknown;
  /** tips attached to chosen options */
  tips?: string[];
  /** question sets: one result per question */
  items?: Result[];
};

/** What a page passes to an embedded block. */
export type ExercisePayload = {
  id: string;
  slug: string;
  title: string;
  kind: Kind;
  settings: Settings;
  /** Shown after checking. In assessed mode it comes from the server with the result. */
  explanation: string | null;
} & ({ data: DataOf[Kind]; view?: undefined } | { data?: undefined; view: ViewOf[Kind] });
