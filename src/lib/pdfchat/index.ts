import "server-only";

import { AiBudgetError, completeJson, configuredProviders } from "@/lib/ai";
import { stripPersonal } from "@/lib/help/agent-core";
import { entitlement, recordUse } from "@/lib/plans";
import { inLiveExam } from "@/lib/tutor";

import { parseReply, systemPrompt, userPrompt, type Chunk, type PdfLang, type PdfTurn } from "./rules";

/*
 * PDF assistant (Step 18). The browser sends the question with the few page-tagged excerpts it
 * picked from the person's PDF (the file itself never leaves their device). Signed-in only, a
 * daily quota per person (plan feature `ai.pdf`) and a site-wide daily cap (Admin → Settings → AI
 * budget → pdf). Closed while the person has a live exam running. Nothing is stored; personal
 * details are removed before the AI call.
 */

export type PdfResult = { ok: true; answer: string; pages: number[]; remaining: number | null } | { ok: false; error: "exam" | "quota" | "busy" | "unavailable" };

export async function pdfAllowance(userId: string) {
  const e = await entitlement(userId, "ai.pdf");
  return { allowed: e.allowed, remaining: e.remaining };
}

export async function askPdf(userId: string, input: { question: string; fileName: string; chunks: Chunk[]; history: PdfTurn[]; lang: PdfLang }): Promise<PdfResult> {
  if (configuredProviders().length === 0) return { ok: false, error: "unavailable" };
  if (await inLiveExam(userId)) return { ok: false, error: "exam" };
  const allowance = await pdfAllowance(userId);
  if (!allowance.allowed) return { ok: false, error: "quota" };

  const chunks = input.chunks.map((c) => ({ page: c.page, text: stripPersonal(c.text) }));
  const history = input.history.map((h) => ({ role: h.role, text: stripPersonal(h.text) }));
  let reply: { answer: string; pages: number[] } | null = null;
  try {
    const r = await completeJson({
      system: systemPrompt(input.lang, stripPersonal(input.fileName), chunks),
      user: userPrompt(stripPersonal(input.question), history),
      maxOutputTokens: 1000,
      temperature: 0.3,
      feature: "pdf",
    });
    reply = parseReply(r.text, chunks.map((c) => c.page));
  } catch (err) {
    if (err instanceof AiBudgetError) return { ok: false, error: "busy" };
    console.warn("[pdf] ai", err instanceof Error ? err.message : err);
    return { ok: false, error: "unavailable" };
  }
  if (!reply) return { ok: false, error: "unavailable" };
  await recordUse(userId, "ai.pdf");
  return { ok: true, ...reply, remaining: allowance.remaining === null ? null : Math.max(0, allowance.remaining - 1) };
}
