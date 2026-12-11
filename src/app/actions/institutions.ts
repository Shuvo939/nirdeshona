"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { roleAtLeast } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { exams } from "@/lib/db/schema";
import { setJoinCode } from "@/lib/exam/competition";
import { ipOf, rateLimited } from "@/lib/edge";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { createInstitution, joinInstitution, memberRole, regenerateCode, removeMember } from "@/lib/institutions";
import { isInstStaff, NAME_MAX, NAME_MIN } from "@/lib/institutions/rules";
import { href } from "@/lib/utils";

const langOf = (fd: FormData): Locale => {
  const l = fd.get("lang");
  return isLocale(l) ? l : "bn";
};
const back = (lang: Locale, problem: string) => redirect(href(lang, `/institutions?problem=${problem}`));

/** A teacher (site role) creates an institution and becomes its admin. */
export async function createInstitutionAction(fd: FormData): Promise<void> {
  const user = await actionUser("teacher");
  const lang = langOf(fd);
  const name = String(fd.get("name") ?? "").replace(/\s+/g, " ").trim();
  if (name.length < NAME_MIN || name.length > NAME_MAX) back(lang, "name");
  if (await rateLimited("strict", `inst-create:${user.id}`)) back(lang, "many");
  const inst = await createInstitution(user.id, name);
  await logActivity(user.id, "institution.create", { type: "institution", id: inst.id });
  redirect(href(lang, `/institutions/${inst.slug}`));
}

/** Anyone signed in joins with a student or teacher code. */
export async function joinInstitutionAction(fd: FormData): Promise<void> {
  const user = await actionUser("student");
  const lang = langOf(fd);
  // Codes are short, so guessing is slowed down per account and per address.
  if ((await rateLimited("strict", `inst-join:${user.id}`)) || (await rateLimited("strict", `inst-join:${ipOf(await headers())}`))) back(lang, "many");
  const r = await joinInstitution(user.id, fd.get("code"));
  if ("error" in r) back(lang, "code");
  else {
    if (r.changed) await logActivity(user.id, "institution.join", { type: "institution", id: r.id }, { role: r.role });
    redirect(href(lang, `/institutions/${r.slug}`));
  }
}

const Id = z.uuid();

/** A new student code (any staff member) or teacher code (admins only). */
export async function regenerateInstitutionCode(institutionId: string, kind: "student" | "teacher"): Promise<ActionState> {
  const user = await actionUser("student");
  if (!Id.safeParse(institutionId).success || (kind !== "student" && kind !== "teacher")) return { error: "invalid" };
  const role = await memberRole(institutionId, user.id);
  if (kind === "teacher" ? role !== "admin" : !isInstStaff(role)) return { error: "forbidden" };
  await regenerateCode(institutionId, kind);
  revalidatePath("/[lang]/institutions/[slug]", "page");
  // The code itself is not logged.
  await logActivity(user.id, "institution.code_regenerate", { type: "institution", id: institutionId }, { kind });
  return { ok: true };
}

/** An admin removes a member; anyone may leave. The last admin can do neither. */
export async function removeInstitutionMember(institutionId: string, userId: string): Promise<ActionState> {
  const user = await actionUser("student");
  if (!Id.safeParse(institutionId).success || !userId) return { error: "invalid" };
  if (userId !== user.id && (await memberRole(institutionId, user.id)) !== "admin") return { error: "forbidden" };
  const r = await removeMember(institutionId, userId);
  if ("error" in r) return { error: r.error };
  revalidatePath("/[lang]/institutions", "page");
  revalidatePath("/[lang]/institutions/[slug]", "page");
  await logActivity(user.id, userId === user.id ? "institution.leave" : "institution.remove_member", { type: "institution", id: institutionId }, { userId });
  return { ok: true };
}

/**
 * Link a competition to one of your institutions (or unlink it). Linking makes it an institution
 * quiz (a join code is made if it has none); its members then register without the code.
 */
export async function linkExamInstitution(examId: string, institutionId: string | null): Promise<ActionState & { code?: string | null }> {
  const user = await actionUser("teacher");
  if (!Id.safeParse(examId).success || (institutionId !== null && !Id.safeParse(institutionId).success)) return { error: "invalid" };
  const [exam] = await db.select({ mode: exams.mode, competition: exams.competition, joinCode: exams.joinCode }).from(exams).where(eq(exams.id, examId));
  if (!exam) return { error: "not found" };
  if (institutionId) {
    if (exam.mode !== "live" || !exam.competition) return { error: "Turn the competition on first." };
    // Site admins may link any institution; others only one they teach at.
    if (!roleAtLeast(user.role, "admin") && !isInstStaff(await memberRole(institutionId, user.id))) return { error: "You are not a teacher at that institution." };
  }
  await db.update(exams).set({ institutionId, updatedAt: new Date() }).where(eq(exams.id, examId));
  const code = institutionId && !exam.joinCode ? await setJoinCode(examId, true) : exam.joinCode;
  revalidatePath("/[lang]/exams", "page");
  revalidatePath("/[lang]/exams/[slug]", "page");
  revalidatePath("/[lang]/institutions/[slug]", "page");
  revalidatePath("/bn");
  revalidatePath("/en");
  await logActivity(user.id, institutionId ? "exam.institution_link" : "exam.institution_unlink", { type: "exam", id: examId }, { institutionId });
  return { ok: true, code };
}
