"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { examPatterns, type PatternSection } from "@/lib/db/schema";
import { generateChapterTests, generateFromPattern, type Shortfall } from "@/lib/exam/patterns";
import { templateByKey } from "@/lib/exam/patterns/rules";

const pct = z.coerce.number().int().min(0).max(100);
const Section = z.object({
  title: z.string().trim().min(1, "Every section needs a name").max(120),
  subjectId: z.uuid().nullable(),
  chapterId: z.uuid().nullable(),
  count: z.coerce.number().int().min(1).max(300),
  marks: z.coerce.number().min(0.25).max(20),
  mix: z.object({ easy: pct, medium: pct, hard: pct }).nullable(),
});
const PatternInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Name the pattern").max(120),
  description: z.string().trim().max(1000).nullable().transform((v) => v || null),
  levelId: z.uuid().nullable(),
  sections: z.array(Section).min(1, "Add a section").max(30),
  durationMinutes: z.coerce.number().int().min(1).max(600),
  negativePerWrong: z.coerce.number().min(0).max(5).nullable(),
  preset: z.enum(["normal", "bcs"]),
  passPercent: z.coerce.number().int().min(0).max(100).nullable(),
  locale: z.enum(["bn", "en"]),
  hidden: z.boolean().default(false),
});
export type PatternPayload = {
  id?: string;
  name: string;
  description: string | null;
  levelId: string | null;
  sections: PatternSection[];
  durationMinutes: number;
  negativePerWrong: number | null;
  preset: "normal" | "bcs";
  passPercent: number | null;
  locale: "bn" | "en";
  hidden: boolean;
};

const PATH = "/[lang]/admin/exams/patterns";

export async function savePattern(payload: PatternPayload): Promise<{ ok?: boolean; id?: string; error?: string }> {
  const user = await actionUser("teacher");
  const parsed = PatternInput.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).slice(0, 3).join("; ") };
  const { id, ...v } = parsed.data;
  // A chapter only makes sense under a subject.
  const sections = v.sections.map((s) => ({ ...s, chapterId: s.subjectId ? s.chapterId : null }));
  let saved = id;
  if (id) await db.update(examPatterns).set({ ...v, sections, updatedAt: new Date() }).where(eq(examPatterns.id, id));
  else [{ id: saved }] = await db.insert(examPatterns).values({ ...v, sections, createdBy: user.id }).returning({ id: examPatterns.id });
  await logActivity(user.id, id ? "pattern.update" : "pattern.create", { type: "exam_pattern", id: saved! }, { name: v.name });
  revalidatePath(PATH, "layout");
  return { ok: true, id: saved };
}

/** A new pattern from a built-in template (sections still need subjects). */
export async function patternFromTemplate(key: string): Promise<{ id?: string; error?: string }> {
  const user = await actionUser("teacher");
  const t = templateByKey(key);
  if (!t) return { error: "Unknown template" };
  const [row] = await db
    .insert(examPatterns)
    .values({
      name: t.name,
      description: t.description,
      template: t.key,
      sections: t.sections.map((s) => ({ ...s, subjectId: null, chapterId: null, mix: null })),
      durationMinutes: t.durationMinutes,
      negativePerWrong: t.negativePerWrong,
      preset: t.preset,
      passPercent: t.passPercent,
      createdBy: user.id,
    })
    .returning({ id: examPatterns.id });
  await logActivity(user.id, "pattern.create", { type: "exam_pattern", id: row.id }, { template: key });
  revalidatePath(PATH, "layout");
  return { id: row.id };
}

const GenInput = z.object({
  patternId: z.uuid(),
  title: z.string().trim().min(2).max(200),
  kind: z.enum(["fixed", "random"]),
  poolFactor: z.coerce.number().int().min(2).max(5).default(3),
  mode: z.enum(["practice", "live"]),
});

export async function generateExam(input: z.input<typeof GenInput>): Promise<{ examId?: string; shortfalls?: Shortfall[]; error?: string }> {
  const user = await actionUser("teacher");
  const parsed = GenInput.safeParse(input);
  if (!parsed.success) return { error: "Check the title and options." };
  const r = await generateFromPattern(parsed.data.patternId, parsed.data, user.id);
  if ("error" in r) return { error: r.error };
  await logActivity(user.id, "exam.generate", { type: "exam", id: r.examId }, { patternId: parsed.data.patternId, kind: parsed.data.kind, short: r.shortfalls.length });
  revalidatePath(PATH, "layout");
  return r;
}

const ChapterInput = z.object({ subjectId: z.uuid(), count: z.coerce.number().int().min(5).max(100), durationMinutes: z.coerce.number().int().min(5).max(180), locale: z.enum(["bn", "en"]) });

export async function makeChapterTests(input: z.input<typeof ChapterInput>) {
  const user = await actionUser("teacher");
  const parsed = ChapterInput.safeParse(input);
  if (!parsed.success) return { error: "Check the subject and numbers." };
  const r = await generateChapterTests(parsed.data, user.id);
  await logActivity(user.id, "exam.chapter_tests", { type: "subject", id: parsed.data.subjectId }, { made: r.made });
  revalidatePath("/[lang]/admin/exams", "page");
  return r;
}
