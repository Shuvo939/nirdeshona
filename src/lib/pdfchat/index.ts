import "server-only";

import { fileReaderConfigured } from "@/lib/ai";
import type { OwnErrorCode } from "@/lib/ai/own-rules";
import { runForUser } from "@/lib/ai/run";
import { stripPersonal } from "@/lib/help/agent-core";

import { runTitle } from "@/lib/study/run-rules";
import { saveRun } from "@/lib/study/runs";

import { PDF_CONTRACT } from "./contract";
import { PDF_JOB_CONTRACT } from "./job-contract";
import { isPageJob, jobPrompt, parseJob, type JobValue, type PdfJob } from "./jobs";
import { pictureNote } from "./picture";
import { parseReply, systemPrompt, userPrompt, type Chunk, type PdfLang, type PdfTurn } from "./rules";

/*
 * PDF assistant (Step 18). The browser sends the question with the few page-tagged excerpts it
 * picked from the person's PDF (the file itself never leaves their device). Signed-in only,
 * paid with AI credits (lib/credits). Closed while the person has a live exam running. Questions and their
 * answers are not stored here; what a page job makes (a summary, definitions, questions) goes to the
 * person's own history (lib/study/runs). Personal details are removed before the AI call.
 */

/** Pages as one JPEG, when the text alone can't carry them. Used for the one call, stored nowhere. */
export type Picture = { data: ArrayBuffer; pages: number[] };

/** With no reader of pictures at hand the text still goes. */
const shown = (p?: Picture) => (p && fileReaderConfigured() ? { photo: p.data, note: pictureNote(p.pages) } : { photo: undefined, note: "" });

export type PdfResult = { ok: true; /** Their own AI made it. */ own?: boolean; answer: string; pages: number[]; remaining: number | null } | { ok: false; error: "exam" | "quota" | "limit" | "price" | "busy" | "unavailable" | "rejected" | `own_${OwnErrorCode}` };

export async function askPdf(userId: string, input: { question: string; fileName: string; chunks: Chunk[]; history: PdfTurn[]; lang: PdfLang; picture?: Picture }): Promise<PdfResult> {
  const { photo, note } = shown(input.picture);
  const chunks = input.chunks.map((c) => ({ page: c.page, text: stripPersonal(c.text) }));
  const history = input.history.map((h) => ({ role: h.role, text: stripPersonal(h.text) }));
  const question = stripPersonal(input.question);
  const r = await runForUser({
    userId,
    action: "pdf",
    photo,
    contract: PDF_CONTRACT,
    context: () => ({ lang: input.lang, question, chunks }),
    request: () => ({
      system: systemPrompt(input.lang, stripPersonal(input.fileName), chunks, note),
      user: userPrompt(question, history),
    }),
    parse: (text) => parseReply(text, chunks.map((c) => c.page)),
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, own: r.source === "user" || undefined, ...r.value, remaining: r.remaining };
}

export type PdfJobResult = ({ ok: true; /** Their own AI made it. */ own?: boolean; runId: string | null; remaining: number | null } & JobValue) | { ok: false; error: Extract<PdfResult, { ok: false }>["error"] | "empty" };

/** A summary, the definitions or likely questions of chosen pages; or a selected passage explained, translated or asked about. */
export async function pdfJob(userId: string, input: { job: PdfJob; fileName: string; chunks: Chunk[]; pages: string; lang: PdfLang; picture?: Picture }): Promise<PdfJobResult> {
  const { photo, note } = shown(input.picture);
  const { job, lang } = input;
  const chunks = input.chunks.map((c) => ({ page: c.page, text: stripPersonal(c.text) }));
  const file = stripPersonal(input.fileName);
  const r = await runForUser({
    userId,
    action: isPageJob(job) ? "pdfjob" : "pdf",
    photo,
    contract: PDF_JOB_CONTRACT,
    context: () => ({ job, lang, chunks }),
    request: () => ({ system: jobPrompt(job, lang, file, chunks, note), user: "Do it now." }),
    parse: (text) => parseJob(text, job, chunks.map((c) => c.page)),
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" ? "empty" : r.error === "photo" ? "unavailable" : r.error };
  const { answer, items, pages } = r.value;
  const runId = isPageJob(job) ? await saveRun(userId, "pdf", { title: runTitle(input.fileName.replace(/\.pdf$/i, "")), input: { file: input.fileName, job, pages: input.pages }, result: { answer, items } }) : null;
  return { ok: true, own: r.source === "user" || undefined, answer, items, pages, runId, remaining: r.remaining };
}
