"use server";

import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { deleteLearned, saveLearned, setLearnedStatus } from "@/lib/help/learned";

const Input = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  locale: z.enum(["bn", "en"]),
  question: z.string().trim().min(3).max(300),
  kind: z.enum(["help", "study"]),
  status: z.enum(["live", "hidden"]),
  keywords: z.string().max(1000).transform((s) => [...new Set(s.split(/[,\n،]/).map((k) => k.trim()).filter(Boolean))].slice(0, 30)),
});

/** Create or edit one of Disha's learned answers. The versions come as answer_0, answer_1, … */
export async function saveSathiAnswer(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const parsed = Input.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const answers = [...form.entries()]
    .filter(([k]) => /^answer_\d+$/.test(k))
    .map(([, v]) => String(v).trim())
    .filter((a) => a.length >= 5)
    .slice(0, 5);
  if (!answers.length) return { fieldErrors: { answer_0: "Write at least one answer (5 characters or more)." } };
  if (answers.some((a) => a.length > 4000)) return { error: "An answer is too long (at most 4,000 characters)." };
  const { id, ...data } = parsed.data;
  try {
    const saved = await saveLearned(id ?? null, { ...data, answers }, me.id);
    await logActivity(me.id, id ? "sathi.update" : "sathi.create", { type: "sathi_answer", id: saved }, { locale: data.locale, versions: answers.length });
    return { ok: true, id: saved };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    return { error: /unique|duplicate/i.test(msg) ? "Disha already has an answer for this question in this language — edit that one." : msg };
  }
}

export async function setSathiAnswerStatus(id: string, status: "live" | "hidden"): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  await setLearnedStatus(id, status, me.id);
  await logActivity(me.id, status === "hidden" ? "sathi.hide" : "sathi.show", { type: "sathi_answer", id });
  return { ok: true };
}

export async function deleteSathiAnswer(id: string): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  await deleteLearned(id);
  await logActivity(me.id, "sathi.delete", { type: "sathi_answer", id });
  return { ok: true };
}
