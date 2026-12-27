import "server-only";

import { runForUser } from "@/lib/ai/run";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement } from "@/lib/plans";

import { PDF_CONTRACT } from "./contract";
import { parseReply, systemPrompt, userPrompt, type Chunk, type PdfLang, type PdfTurn } from "./rules";

/*
 * PDF assistant (Step 18). The browser sends the question with the few page-tagged excerpts it
 * picked from the person's PDF (the file itself never leaves their device). Signed-in only, a
 * daily quota per person (plan feature `ai.pdf`) and a site-wide daily cap (Admin → Settings → AI
 * budget → pdf). Closed while the person has a live exam running. Nothing is stored; personal
 * details are removed before the AI call.
 */

export type PdfResult = { ok: true; answer: string; pages: number[]; remaining: number | null } | { ok: false; error: "exam" | "quota" | "busy" | "unavailable" | "rejected" };

export async function pdfAllowance(userId: string) {
  const e = await entitlement(userId, "ai.pdf");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function askPdf(userId: string, input: { question: string; fileName: string; chunks: Chunk[]; history: PdfTurn[]; lang: PdfLang }): Promise<PdfResult> {
  const chunks = input.chunks.map((c) => ({ page: c.page, text: stripPersonal(c.text) }));
  const history = input.history.map((h) => ({ role: h.role, text: stripPersonal(h.text) }));
  const question = stripPersonal(input.question);
  const r = await runForUser({
    userId,
    feature: "ai.pdf",
    contract: PDF_CONTRACT,
    context: () => ({ lang: input.lang, question, chunks }),
    request: () => ({
      system: systemPrompt(input.lang, stripPersonal(input.fileName), chunks),
      user: userPrompt(question, history),
    }),
    parse: (text) => parseReply(text, chunks.map((c) => c.page)),
  });
  if (!r.ok) return { ok: false, error: r.error === "invalid" || r.error === "photo" ? "unavailable" : r.error };
  return { ok: true, ...r.value, remaining: r.remaining };
}
