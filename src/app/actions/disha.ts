"use server";

import { z } from "zod";

import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { assignReport, draftFix, fixReport, noteReport, rejectReport } from "@/lib/help/reports";

const id = z.uuid();

export async function assignReportAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ id, to: z.string().max(80) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "invalid" };
  return (await assignReport(p.data.id, p.data.to || null, me.id)) ? { ok: true } : { error: "Report not found." };
}

export async function noteReportAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ id, text: z.string().trim().min(2, "Write the note.").max(1000) }).safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  return (await noteReport(p.data.id, p.data.text, { id: me.id, name: me.name })) ? { ok: true } : { error: "Report not found." };
}

const Fix = z.object({
  id,
  question: z.string().trim().min(3, "Write the question.").max(300),
  keywords: z.string().max(1000).default("").transform((s) => [...new Set(s.split(/[,\n،]/).map((k) => k.trim()).filter(Boolean))].slice(0, 30)),
  human: z.string().optional().transform((v) => v === "on"),
  refund: z.string().optional().transform((v) => v === "on"),
  reply: z.string().trim().max(300).default("").transform((v) => v || null),
});

/** Publish the right answer: every open report of this question is closed and its sender told. */
export async function fixReportAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = Fix.safeParse(Object.fromEntries(form));
  if (!p.success) return { fieldErrors: fieldErrors(p.error.issues) };
  const answers = [...form.entries()]
    .filter(([k]) => /^answer_\d+$/.test(k))
    .map(([, v]) => String(v).trim())
    .filter((a) => a.length >= 5)
    .slice(0, 5);
  if (!answers.length && !p.data.human) return { fieldErrors: { answer_0: "Write the right answer (5 characters or more)." } };
  if (answers.some((a) => a.length > 4000)) return { error: "An answer is too long (at most 4,000 characters)." };
  const { id: report, ...fix } = p.data;
  const done = await fixReport(report, { ...fix, answers }, me.id);
  return done ? { ok: true, id: done.answerId } : { error: "Report not found." };
}

export async function rejectReportAction(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const p = z.object({ id, reply: z.string().trim().max(300).default("") }).safeParse(Object.fromEntries(form));
  if (!p.success) return { error: "invalid" };
  await rejectReport(p.data.id, p.data.reply || null, me.id);
  return { ok: true };
}

export async function draftFixAction(report: string): Promise<{ answers?: string[]; error?: string }> {
  await actionUser("editor");
  if (!id.safeParse(report).success) return { error: "invalid" };
  const answers = await draftFix(report);
  return answers ? { answers } : { error: "No draft came back. Write the answer yourself, or try again later." };
}
