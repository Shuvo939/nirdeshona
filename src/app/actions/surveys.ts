"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { surveys } from "@/lib/db/schema";
import { getSurveyAdmin, responseCount } from "@/lib/surveys";
import { AUDIENCES, compatibleEdit, parseQuestions, SURVEY_STATUSES, surveySlug } from "@/lib/surveys/rules";

const opt = (max: number) => z.string().trim().max(max).default("");

function pages() {
  // The list is static (route group "(list)"), so refresh its literal paths; the survey pages render per request.
  for (const l of ["bn", "en"]) revalidatePath(`/${l}/surveys`);
  revalidatePath("/[lang]/surveys", "layout");
  revalidatePath("/[lang]/admin/surveys", "layout");
}

const SurveyInput = z.object({
  id: z.union([z.uuid(), z.literal("")]).transform((v) => v || null),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes").max(80).default(""),
  titleBn: z.string().trim().min(3, "Add the Bangla title").max(140),
  titleEn: opt(140),
  introBn: opt(4000),
  introEn: opt(4000),
  audience: z.enum(AUDIENCES),
  showResults: z.literal("on").optional(),
  closesOn: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
  status: z.enum(SURVEY_STATUSES),
  questions: z.string().max(100_000),
});

/** Create or update a survey (editor). Questions that already have answers can be reworded, not removed. */
export async function saveSurvey(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const parsed = SurveyInput.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: sid, slug: wanted, showResults, questions: json, ...v } = parsed.data;
  const q = parseQuestions(json);
  if ("error" in q) return { fieldErrors: { questions: q.error } };
  if (sid) {
    const old = await getSurveyAdmin(sid);
    if (!old) return { error: "That survey no longer exists." };
    if (await responseCount(sid)) {
      const problem = compatibleEdit(old.questions, q.questions);
      if (problem) return { fieldErrors: { questions: problem } };
    }
  }
  let slug = wanted || surveySlug(v.titleEn);
  for (let i = 2; i < 100; i++) {
    const [taken] = await db
      .select({ id: surveys.id })
      .from(surveys)
      .where(and(eq(surveys.slug, slug), sid ? ne(surveys.id, sid) : undefined));
    if (!taken) break;
    if (wanted) return { fieldErrors: { slug: "Another survey uses this address" } };
    slug = `${slug.replace(/-\d+$/, "")}-${i}`;
  }
  const values = { ...v, slug, showResults: showResults === "on", questions: q.questions };
  if (sid) {
    await db.update(surveys).set({ ...values, updatedAt: new Date() }).where(eq(surveys.id, sid));
    await logActivity(user.id, "survey.update", { type: "survey", id: sid }, { status: v.status, questions: q.questions.length });
    pages();
    return { ok: true, id: sid };
  }
  const [row] = await db.insert(surveys).values({ ...values, createdBy: user.id }).returning({ id: surveys.id });
  await logActivity(user.id, "survey.create", { type: "survey", id: row.id }, { status: v.status, questions: q.questions.length });
  pages();
  return { ok: true, id: row.id };
}

/** Delete a survey nobody answered; otherwise close it (its answers stay). */
export async function removeSurvey(sid: string): Promise<{ ok: boolean; closed?: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(sid).success) return { ok: false };
  if (await responseCount(sid)) {
    await db.update(surveys).set({ status: "closed", updatedAt: new Date() }).where(eq(surveys.id, sid));
    await logActivity(user.id, "survey.close", { type: "survey", id: sid });
    pages();
    return { ok: true, closed: true };
  }
  const gone = await db.delete(surveys).where(eq(surveys.id, sid)).returning({ id: surveys.id });
  if (gone.length) await logActivity(user.id, "survey.delete", { type: "survey", id: sid });
  pages();
  return { ok: gone.length > 0 };
}
