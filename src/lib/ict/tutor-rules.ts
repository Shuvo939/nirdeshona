/*
 * The HSC ICT tutor's pure parts: the teaching modes, the prompt (grounded in the lesson the
 * student is on), and reading the reply. No network — tested in tutor-rules.test.ts.
 */
import { stripPersonal } from "@/lib/help/agent-core";

export const MODES = ["explain", "code", "mistake", "hint", "example", "test", "steps"] as const;
export type TutorMode = (typeof MODES)[number];

export const CODE_MAX = 6000;
export const QUESTION_MAX = 600;
export const CONTEXT_MAX = 2400;

const MODE_TASK: Record<TutorMode, string> = {
  explain: "Explain the concept the student asks about in simple Bangla with one everyday example. Start from the basic idea, then the detail.",
  code: "Explain what the student's code does, line by line where useful, and what it will print for the given input. Do not rewrite it.",
  mistake: "Find the mistake in the student's code or answer. Point to the line and explain WHY it is wrong and how to think about fixing it. Show at most the one corrected line, never the whole solution.",
  hint: "Give ONE small hint that moves the student forward. Do not give the answer or full code.",
  example: "Give one short, different worked example of the same idea (a new small problem with its solution), so the student can compare.",
  test: "Ask the student 3 short questions (one at a time is fine to list) that check understanding of this topic, without answers. Tell them to reply with their answers.",
  steps: "Solve or explain step by step with numbered steps, each one short. Show the reasoning, not only the result.",
};

export function systemPrompt(mode: TutorMode, lesson: { title: string; text: string } | null): string {
  return [
    "You are Nirdeshona's HSC ICT tutor for Bangladeshi students (NCTB syllabus: chapters 1–6, C programming, HTML, SQL, number systems, logic gates, networking).",
    "Reply in clear, friendly Bangla; keep English technical terms beside the Bangla (e.g. ভেরিয়েবল (variable)). Use Markdown; put code in fenced blocks.",
    "Teach, don't just answer: the student should understand and do the next step themselves.",
    "Be accurate. If something is outside the HSC syllabus say so. If you are not sure, say you are not sure instead of guessing. Never invent board-exam rules, marks or syllabus facts.",
    "This is practice help, not board marking: never present a mark or grade as official.",
    `Task: ${MODE_TASK[mode]}`,
    lesson ? `The student is on the lesson "${lesson.title}". Lesson text (ground your answer in it):\n"""${lesson.text.slice(0, CONTEXT_MAX)}"""` : "",
    'Return JSON only: {"answer": "<markdown>"}',
  ]
    .filter(Boolean)
    .join("\n");
}

export function userPrompt(input: { question: string; code?: string; lang?: string; output?: string }): string {
  const q = stripPersonal(input.question.slice(0, QUESTION_MAX));
  const parts = [`Student: ${q || "(no question — help with the code below)"}`];
  if (input.code?.trim()) parts.push(`Code (${input.lang ?? "c"}):\n\`\`\`\n${input.code.slice(0, CODE_MAX)}\n\`\`\``);
  if (input.output?.trim()) parts.push(`Output / error the student got:\n${input.output.slice(0, 1500)}`);
  return parts.join("\n\n");
}

export function parseAnswer(text: string): string | null {
  try {
    const raw = JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, "").trim()) as { answer?: unknown };
    const a = typeof raw.answer === "string" ? raw.answer.trim() : "";
    return a.length >= 2 ? a.slice(0, 5000) : null;
  } catch {
    const t = text.trim();
    return t.length > 20 && !t.startsWith("{") ? t.slice(0, 5000) : null;
  }
}

/** A lesson's own words as plain text, for grounding. */
export function lessonText(blocks: readonly unknown[]): string {
  // Every string inside the blocks (text, definitions, steps, tables, question texts), in order.
  const out: string[] = [];
  const walk = (v: unknown, key = "") => {
    if (typeof v === "string") {
      if (!["t", "lab", "fig", "lang", "kind", "code"].includes(key)) out.push(v);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (k !== "props") walk(x, k);
  };
  walk(blocks);
  return out.join("\n").replace(/[*#`|]/g, " ").replace(/\s+/g, " ").trim();
}
