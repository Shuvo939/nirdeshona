"use server";

import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { parseCsv } from "@/lib/exam/csv";
import { learnedFor, mergeLearned, saveLearned, setLearnedStatus, trashLearned } from "@/lib/help/learned";

const Input = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  locale: z.enum(["bn", "en"]),
  question: z.string().trim().min(3).max(300),
  kind: z.enum(["help", "study"]),
  status: z.enum(["live", "hidden", "pending"]),
  aliases: z.string().max(4000).default("").transform((s) => [...new Set(s.split("\n").map((k) => k.trim()).filter(Boolean))].slice(0, 30)),
  first: z.string().optional().transform((v) => v === "on"),
  human: z.string().optional().transform((v) => v === "on"),
  expiresAt: z.string().max(10).default("").transform((v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T23:59:59+06:00`) : null)),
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
  if (!answers.length && !parsed.data.human) return { fieldErrors: { answer_0: "Write at least one answer (5 characters or more)." } };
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
  await trashLearned(id, me.id);
  await logActivity(me.id, "sathi.delete", { type: "sathi_answer", id });
  return { ok: true };
}

/** Two answers to one question: keep `into`, and let it be found by the other's words too. */
export async function mergeSathiAnswers(into: string, from: string): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(into).success || !z.uuid().safeParse(from).success) return { error: "invalid" };
  if (!(await mergeLearned(into, from, me.id))) return { error: "One of the two is no longer there. Refresh the page." };
  await logActivity(me.id, "sathi.merge", { type: "sathi_answer", id: into }, { from });
  return { ok: true };
}

const MAX_ROWS = 500;

/** Many answers at once: question, answer, answer_2, answer_3, language, kind, keywords, aliases. Known questions are left alone. */
export async function importSathiAnswers(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("editor");
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Choose a CSV file." };
  if (file.size > 1_000_000) return { error: "The file is too big (at most 1 MB)." };
  const [head, ...rows] = parseCsv(await file.text()).filter((r) => r.some((c) => c.trim()));
  const col = (name: string) => (head ?? []).findIndex((h) => h.trim().toLowerCase() === name);
  const at = { q: col("question"), a: ["answer", "answer_2", "answer_3"].map(col), locale: col("language"), kind: col("kind"), keywords: col("keywords"), aliases: col("aliases") };
  if (at.q < 0 || at.a[0]! < 0) return { error: "The first row must name the columns: at least question and answer." };
  if (rows.length > MAX_ROWS) return { error: `At most ${MAX_ROWS} rows at a time.` };
  const list = (v: string | undefined) => [...new Set((v ?? "").split("|").map((x) => x.trim()).filter(Boolean))].slice(0, 30);
  let added = 0;
  const skipped: number[] = [];
  for (const [i, r] of rows.entries()) {
    const question = (r[at.q] ?? "").trim();
    const answers = at.a.map((c) => (c >= 0 ? (r[c] ?? "").trim() : "")).filter((x) => x.length >= 5 && x.length <= 4000);
    const locale = (at.locale >= 0 ? r[at.locale]!.trim().toLowerCase() : "") === "en" ? "en" : "bn";
    if (question.length < 3 || question.length > 300 || !answers.length || (await learnedFor(locale, question))) {
      skipped.push(i + 2);
      continue;
    }
    await saveLearned(null, { locale, question, answers, keywords: list(r[at.keywords]), aliases: list(r[at.aliases]), kind: r[at.kind]?.trim() === "study" ? "study" : "help", status: "live" }, me.id);
    added++;
  }
  await logActivity(me.id, "sathi.import", undefined, { added, skipped: skipped.length });
  if (skipped.length) return { error: `${added} added. Left out (already there, or missing a question or answer): row ${skipped.slice(0, 30).join(", ")}${skipped.length > 30 ? "…" : ""}.` };
  return { ok: true };
}
