import type { PageJob, PdfItem } from "@/lib/pdfchat/jobs";
import type { Feedback, Part } from "@/lib/writing/rules";
import { rightAnswer, type Hardness, type QuizAnswer, type QuizQuestion, type QuizType } from "@/lib/quizmaker/rules";

/* What a study tool keeps in its history (tool_runs), shared by the server and the browser. */

export const RUN_TOOLS = ["writing", "quiz", "pdf"] as const;
export type RunTool = (typeof RUN_TOOLS)[number];

export type RunData = {
  writing: { input: { question: string; parts: Part[]; level: string | null; bankId: string | null }; result: Feedback };
  quiz: { input: { text: string; count: number; type: QuizType; hardness: Hardness }; result: { questions: QuizQuestion[]; answers?: QuizAnswer[] } };
  pdf: { input: { file: string; job: PageJob; /** "3–8" */ pages: string }; result: { answer: string; items: PdfItem[] } };
};

export type Run<T extends RunTool = RunTool> = {
  [K in RunTool]: { id: string; tool: K; title: string; score: number | null; max: number | null; parentId: string | null; shareKey: string | null; helpful: boolean | null; createdAt: string } & RunData[K];
}[T];
export type RunRow = { id: string; tool: RunTool; title: string; score: number | null; max: number | null; shared: boolean; createdAt: string };

/** One line, at most 90 characters: what the history shows. */
export function runTitle(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > 90 ? `${line.slice(0, 88).trimEnd()}…` : line || "—";
}

/** What a share page may show: a writing check shows it all, a quiz never its source text, a PDF answer only the answer. */
export function shared(run: Run): Run {
  if (run.tool === "quiz") return { ...run, input: { ...run.input, text: "" }, result: { questions: run.result.questions.map((q) => ({ ...q, line: "" })) } };
  return run;
}
/** Everything public in it, for the content filter. */
export function publicText(run: Run): string {
  if (run.tool === "quiz") return [run.title, ...run.result.questions.flatMap((q) => [q.stem, ...q.options, rightAnswer(q, "bn"), q.explanation])].join("\n");
  if (run.tool === "writing") return [run.title, run.input.question, ...run.input.parts.map((p) => p.answer)].join("\n");
  return [run.title, run.result.answer, ...run.result.items.flatMap((i) => [i.front, i.back])].join("\n");
}
