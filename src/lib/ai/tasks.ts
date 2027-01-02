/*
 * Which AI does which job, in one place (pure). The key is the `feature` of a call, as in ai_calls.
 * `chain` is the order: the next one answers when one fails, is resting, or its reply fails the
 * checks. The owner can change the first one in Admin → AI tasks (lib/ai/task-store). A person's
 * own AI never comes here for the site's own jobs (help, translation, safety).
 */

export type TaskProvider = "gemini" | "workers-ai";
/** model null = the site's Gemini model (GEMINI_MODEL). */
export type Step = { provider: TaskProvider; model: string | null };
export type Task = {
  label: string;
  /** What people see when every model fails. */
  after: string;
  chain: Step[];
  timeoutMs: number;
  /** Ceilings per call; a tool's own contract may ask for less. */
  maxInputChars: number;
  maxOutputTokens: number;
  /** Which providers the owner may choose. Marking stays with Gemini. */
  allowed: TaskProvider[];
  /** Has written samples to try a model on before switching (lib/ai/samples). */
  tested?: boolean;
};

const G: Step = { provider: "gemini", model: null };
export const GPT_OSS = "@cf/openai/gpt-oss-20b";
export const SAFETY_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const W: Step = { provider: "workers-ai", model: GPT_OSS };
const SAFE: Step = { provider: "workers-ai", model: SAFETY_MODEL };
const gemini = (label: string, after: string, maxInputChars: number, maxOutputTokens: number, timeoutMs = 60_000): Task => ({ label, after, chain: [G], timeoutMs, maxInputChars, maxOutputTokens, allowed: ["gemini"] });

export const TASKS = {
  support: { label: "Disha: help about the site", after: "The help form", chain: [W, G], timeoutMs: 12_000, maxInputChars: 12_000, maxOutputTokens: 2000, allowed: ["workers-ai", "gemini"], tested: true },
  chat: { label: "Disha: everyday talk and general knowledge", after: "What Disha can say without AI", chain: [G], timeoutMs: 20_000, maxInputChars: 12_000, maxOutputTokens: 2000, allowed: ["gemini", "workers-ai"], tested: true },
  study: { label: "Disha: a study answer from our own texts, free", after: "The offer to use credits", chain: [W, G], timeoutMs: 15_000, maxInputChars: 20_000, maxOutputTokens: 2000, allowed: ["workers-ai", "gemini"] },
  "disha-check": gemini("Second check of a kept Disha answer", "Only the very same question gets it", 20_000, 700),
  "disha-fill": gemini("Disha: answers made beforehand", "The next run", 60_000, 12_000),
  // Checked by a stronger model than the one that wrote it.
  "disha-fill-check": { ...gemini("Disha: checking them", "They wait", 60_000, 12_000), chain: [{ provider: "gemini", model: "gemini-3.8-flash" }] },
  "disha-fill-sample": { ...gemini("Disha: checking 20 of each batch again", "They wait", 60_000, 12_000), chain: [{ provider: "gemini", model: "gemini-4-neon" }] },
  translation: { label: "Comment translation", after: "The comment as it was written", chain: [W, G], timeoutMs: 20_000, maxInputChars: 40_000, maxOutputTokens: 6000, allowed: ["workers-ai", "gemini"], tested: true },
  moderation_text: { label: "Safety check of public writing", after: "The word rules decide", chain: [SAFE], timeoutMs: 6000, maxInputChars: 8000, maxOutputTokens: 60, allowed: ["workers-ai"] },
  moderation_image: { label: "Safety check of pictures", after: "People's reports decide", chain: [SAFE], timeoutMs: 6000, maxInputChars: 20_000_000, maxOutputTokens: 60, allowed: ["workers-ai"] },
  tutor: gemini("Disha's teacher and the ICT tutor", "“Try again”, credits given back", 80_000, 4000),
  pdf: gemini("PDF assistant", "“Try again”, credits given back", 150_000, 4000),
  summary: gemini("Note summary", "“Try again”, credits given back", 120_000, 3000),
  quizmaker: gemini("Quiz from notes", "“Try again”, credits given back", 120_000, 6000),
  coach: gemini("Coach's plan", "“Try again”, credits given back", 80_000, 3000),
  writing: gemini("Written-answer check", "“Try again”, credits given back", 120_000, 5000),
  "writing-checks": gemini("Checks for a practice question (kept)", "“Try again”, credits given back", 20_000, 5000),
  cv: gemini("Words for a CV or cover letter", "“Try again”, credits given back", 30_000, 2500),
  scan: gemini("Reading a photographed page", "“Try again”, credits given back", 40_000, 8000),
  grading: gemini("Marking exam answers", "A teacher marks it", 200_000, 12_000, 90_000),
  "grading-shadow": gemini("Marking by checks, only to compare", "Nothing: the student has their mark", 200_000, 12_000, 90_000),
  // Solved without the answer by a stronger model where there is one: a wrong "the key is wrong" costs a teacher's time.
  "explain-solve": { ...gemini("Explanations: solving the question first", "The next run", 60_000, 6000), chain: [{ provider: "gemini", model: "gemini-3.8-flash" }, G] },
  explain: gemini("Explanations: writing why", "The next run", 60_000, 6000),
  qgen: gemini("Making questions, reading question papers", "Tried again later", 400_000, 40_000, 280_000),
  "article-translation": gemini("Blog post translation", "Tried again later", 400_000, 40_000, 280_000),
  "disha-draft": gemini("Draft of a corrected Disha answer", "The editor writes it", 40_000, 2000),
  autopilot: gemini("Database autopilot's second opinion", "The rules decide", 40_000, 400, 30_000),
} satisfies Record<string, Task>;

export type TaskId = keyof typeof TASKS;
export const TASK_IDS = Object.keys(TASKS) as TaskId[];
export const isTask = (f: string | undefined): f is TaskId => !!f && Object.hasOwn(TASKS, f);

/** Suggestions for the owner; any well-formed name is accepted after a try. */
export const KNOWN_MODELS: Record<TaskProvider, string[]> = {
  gemini: ["gemini-flash-lite-latest", "gemini-2.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-neon"],
  "workers-ai": [GPT_OSS, "@cf/openai/gpt-oss-120b", SAFETY_MODEL],
};
const NAME: Record<TaskProvider, RegExp> = { gemini: /^gemini-[a-z0-9.-]{3,60}$/, "workers-ai": /^@cf\/[a-z0-9-]+\/[a-z0-9.-]{3,80}$/ };

/** The owner's choice, if it may be used for this job. */
export function cleanStep(task: TaskId, provider: string, model: string): Step | null {
  const allowed: readonly string[] = TASKS[task].allowed;
  if (!allowed.includes(provider)) return null;
  const p = provider as TaskProvider;
  if (!model) return p === "gemini" ? G : null;
  return NAME[p].test(model) ? { provider: p, model } : null;
}

const same = (a: Step, b: Step) => a.provider === b.provider && a.model === b.model;

/** The order for a job: the owner's choice first, then the usual ones. */
export function chainWith(task: TaskId, chosen?: Step | null): Step[] {
  const usual: readonly Step[] = TASKS[task].chain;
  const first = chosen && cleanStep(task, chosen.provider, chosen.model ?? "");
  return first ? [first, ...usual.filter((s) => !same(s, first))] : [...usual];
}
