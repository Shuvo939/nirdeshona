"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { ActionError, actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { canEditExercise, NOT_YOURS } from "@/lib/auth/ownership";
import { db } from "@/lib/db";
import { exerciseAttempts, exercises } from "@/lib/db/schema";
import { KINDS } from "@/lib/exercises/model";
import { bankSource, searchBankForExercise, type BankPick } from "@/lib/exercises/bank";
import { parseExercise } from "@/lib/exercises/parse";
import { readSettings } from "@/lib/exercises/settings";

/*
 * Exercise authoring (teacher+). An exercise readers have tried is archived, never deleted.
 * Saving refreshes cached pages so embeds pick up the change.
 */

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

const Input = z.object({
  id: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
  title: z.string().trim().min(2, "Title is required").max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .max(80)
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.string().regex(/^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/, "Use a–z, 0–9 and dashes (3+ characters)").nullable()),
  locale: z.enum(["bn", "en"]),
  kind: z.enum(KINDS),
  source: z.string().max(20_000),
  explanation: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .transform((v) => (v ? v : null)),
  tags: z
    .string()
    .max(500)
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 12),
    ),
  status: z.enum(["draft", "published", "archived"]),
  mode: z.enum(["practice", "assessed"]),
  feedback: z.enum(["check", "instant", "reveal", "open"]),
  retry: checkbox,
  showSolution: checkbox,
  shuffle: checkbox,
  caseSensitive: checkbox,
  typoTolerance: checkbox,
  checkAtEnd: checkbox,
  attempts: z.coerce.number().int().min(0).max(100),
  passPercent: z.coerce.number().int().min(0).max(100),
});

function newSlug() {
  return `ex-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
}

function refresh() {
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

export async function saveExercise(_prev: ActionState, form: FormData): Promise<ActionState> {
  try {
    const user = await actionUser("teacher");
    const parsed = Input.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
    const v = parsed.data;
    if (v.id && !(await canEditExercise(user, v.id))) throw new ActionError(NOT_YOURS);
    const p = parseExercise(v.kind, v.source);
    if (!p.ok) return { fieldErrors: { source: p.error } };

    const slug = v.slug ?? (v.id ? (await db.select({ slug: exercises.slug }).from(exercises).where(eq(exercises.id, v.id)))[0]?.slug : null) ?? newSlug();
    const [clash] = await db
      .select({ id: exercises.id })
      .from(exercises)
      .where(v.id ? and(eq(exercises.slug, slug), ne(exercises.id, v.id)) : eq(exercises.slug, slug));
    if (clash) return { fieldErrors: { slug: "Another exercise already uses this slug" } };

    const settings = readSettings(v);
    const row = {
      title: v.title,
      slug,
      locale: v.locale,
      kind: v.kind,
      source: v.source,
      data: p.data,
      settings,
      explanation: v.explanation,
      tags: v.tags,
      status: v.status,
      updatedBy: user.id,
      updatedAt: new Date(),
    };
    let id = v.id;
    if (id) {
      const done = await db.update(exercises).set(row).where(eq(exercises.id, id)).returning({ id: exercises.id });
      if (!done.length) throw new ActionError("Exercise not found");
    } else {
      [{ id }] = await db.insert(exercises).values({ ...row, createdBy: user.id }).returning({ id: exercises.id });
    }
    await logActivity(user.id, v.id ? "exercise.update" : "exercise.create", { type: "exercise", id: id! }, { slug, kind: v.kind, status: v.status });
    refresh();
    return { ok: true, id: id! };
  } catch (e) {
    return { error: e instanceof ActionError ? e.message : "Could not save" };
  }
}

/** Deletes an untried exercise; one with attempts is archived so results stay meaningful. */
export async function deleteExercise(id: string): Promise<{ archived?: boolean; error?: string }> {
  try {
    const user = await actionUser("teacher");
    if (!z.uuid().safeParse(id).success) throw new ActionError("Not found");
    if (!(await canEditExercise(user, id))) throw new ActionError(NOT_YOURS);
    const [{ n }] = await db.select({ n: count() }).from(exerciseAttempts).where(eq(exerciseAttempts.exerciseId, id));
    if (n > 0) {
      await db.update(exercises).set({ status: "archived", updatedBy: user.id, updatedAt: new Date() }).where(eq(exercises.id, id));
      await logActivity(user.id, "exercise.archive", { type: "exercise", id });
      refresh();
      return { archived: true };
    }
    await db.delete(exercises).where(eq(exercises.id, id));
    await logActivity(user.id, "exercise.delete", { type: "exercise", id });
    refresh();
    return {};
  } catch (e) {
    return { error: e instanceof ActionError ? e.message : "Could not delete" };
  }
}

/* ------------------------------------------------------------------ from the question bank */

/** Bank questions that can become exercise questions (teacher+). */
export async function findBankQuestions(q: string): Promise<{ items?: BankPick[]; error?: string }> {
  try {
    await actionUser("teacher");
    return { items: await searchBankForExercise(String(q ?? "").slice(0, 200)) };
  } catch (e) {
    if (e instanceof ActionError) return { error: e.message };
    throw e;
  }
}

/** Question-set source text for the chosen bank questions. Nothing is saved here. */
export async function bankQuestionsAsSource(ids: string[]): Promise<{ source?: string; used?: number; skipped?: number; error?: string }> {
  try {
    await actionUser("teacher");
    const parsed = z.array(z.uuid()).min(1).max(50).safeParse(ids);
    if (!parsed.success) return { error: "Pick between 1 and 50 questions." };
    return await bankSource(parsed.data);
  } catch (e) {
    if (e instanceof ActionError) return { error: e.message };
    throw e;
  }
}
