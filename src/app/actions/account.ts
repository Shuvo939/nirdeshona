"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { cookies, headers } from "next/headers";
import { z } from "zod";

import { DELETE_REASONS, deleteAccount, revokeDevice, revokeOtherDevices } from "@/lib/account/security";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { ACCOUNT_HINT_COOKIE } from "@/lib/auth/cookies";
import { getAuth } from "@/lib/auth/server";
import { roleAtLeast } from "@/lib/auth/session";
import { setOnboarded } from "@/lib/counters/user-state";
import { db } from "@/lib/db";
import { joinFields, requestLocale, screenFor } from "@/lib/moderation";
import { accounts, media, profiles, sessions, users } from "@/lib/db/schema";
import { deleteObject } from "@/lib/storage/r2";
import { checkUsername } from "@/lib/profile";
import { normalizeUsername } from "@/lib/profile/link";
import { publicUrl } from "@/lib/storage/url";

const Profile = z.object({
  name: z.string().trim().min(2, "নাম অন্তত ২ অক্ষরের হতে হবে").max(80),
  bio: z.string().trim().max(500).optional(),
  institution: z.string().trim().max(120).optional(),
  levelSlug: z.string().trim().max(40).optional(),
  district: z.string().trim().max(60).optional(),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9০-৯ -]*$/, "সঠিক ফোন নম্বর দিন")
    .optional(),
  username: z.string().trim().max(64).optional(),
});

const USERNAME_ERRORS: Record<string, string> = {
  short: "ইউজারনেম অন্তত ৩ অক্ষরের হতে হবে",
  long: "ইউজারনেম ৩০ অক্ষরের বেশি নয়",
  chars: "শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা, ডট ও আন্ডারস্কোর",
  reserved: "এই ইউজারনেম ব্যবহার করা যাবে না",
  taken: "এই ইউজারনেম আগেই কেউ নিয়েছেন",
};

const blank = (s?: string) => (s && s.length ? s : null);

export async function saveProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser();
  const parsed = Profile.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  // Content filter: names are strict (anything harmful is refused), the rest is the public profile.
  const lang = await requestLocale();
  for (const field of ["name", "username"] as const) {
    const check = await screenFor(user, "name", d[field] ?? "", lang);
    if (!check.ok) return { fieldErrors: { [field]: check.error } };
  }
  const bioCheck = await screenFor(user, "profile", joinFields(d.bio, d.institution), lang);
  if (!bioCheck.ok) return { fieldErrors: { bio: bioCheck.error } };
  // Username: optional; empty clears it (the public profile then uses the id).
  let username: string | null | undefined;
  if (d.username !== undefined) {
    const name = normalizeUsername(d.username);
    if (name) {
      const check = await checkUsername(name, user.id);
      if (!check.ok) return { fieldErrors: { username: USERNAME_ERRORS[check.reason] ?? "invalid" } };
    }
    username = name || null;
  }
  try {
    await db
      .update(users)
      .set({ name: d.name, ...(username !== undefined ? { username } : {}), updatedAt: new Date() })
      .where(eq(users.id, user.id));
  } catch {
    // Unique index race: someone took it between the check and the save.
    return { fieldErrors: { username: USERNAME_ERRORS.taken } };
  }
  const values = { bio: blank(d.bio), institution: blank(d.institution), levelSlug: blank(d.levelSlug), district: blank(d.district), phone: blank(d.phone), updatedAt: new Date() };
  await db
    .insert(profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: values });
  revalidatePath("/[lang]/account", "page");
  revalidatePath("/[lang]/u/[slug]", "page");
  return { ok: true };
}

/** Link an uploaded avatar (media row owned by this user) to the profile; delete the old file. */
export async function setAvatar(mediaId: string | null): Promise<ActionState> {
  const user = await actionUser();
  let key: string | null = null;
  if (mediaId) {
    const [m] = await db
      .select({ key: media.key })
      .from(media)
      .where(and(eq(media.id, mediaId), eq(media.uploadedBy, user.id)));
    if (!m || !m.key.startsWith("avatars/")) return { error: "invalid" };
    key = m.key;
  }
  const [old] = await db.select({ avatarKey: profiles.avatarKey }).from(profiles).where(eq(profiles.userId, user.id));
  await db
    .insert(profiles)
    .values({ userId: user.id, avatarKey: key })
    .onConflictDoUpdate({ target: profiles.userId, set: { avatarKey: key, updatedAt: new Date() } });
  await db.update(users).set({ image: publicUrl(key) }).where(eq(users.id, user.id));
  if (old?.avatarKey && old.avatarKey !== key) {
    await deleteObject("public", old.avatarKey).catch(() => {});
    await db.delete(media).where(eq(media.key, old.avatarKey));
  }
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
  return { ok: true };
}

/** Link an uploaded cover picture to the profile (or remove it); the old file is deleted. */
export async function setCover(mediaId: string | null): Promise<ActionState> {
  const user = await actionUser();
  let key: string | null = null;
  if (mediaId) {
    const [m] = await db
      .select({ key: media.key })
      .from(media)
      .where(and(eq(media.id, mediaId), eq(media.uploadedBy, user.id)));
    if (!m || !m.key.startsWith("covers/")) return { error: "invalid" };
    key = m.key;
  }
  const [old] = await db.select({ coverKey: profiles.coverKey }).from(profiles).where(eq(profiles.userId, user.id));
  await db
    .insert(profiles)
    .values({ userId: user.id, coverKey: key })
    .onConflictDoUpdate({ target: profiles.userId, set: { coverKey: key, updatedAt: new Date() } });
  if (old?.coverKey && old.coverKey !== key) {
    await deleteObject("public", old.coverKey).catch(() => {});
    await db.delete(media).where(eq(media.key, old.coverKey));
  }
  revalidatePath("/[lang]/u/[slug]", "page");
  revalidatePath("/[lang]/account", "page");
  return { ok: true };
}

/* ---------------------------------------------------------------- security */

export async function signOutDevice(sessionId: string): Promise<ActionState> {
  const user = await actionUser();
  if (sessionId === user.sessionId) return { error: "current" };
  await revokeDevice(user.id, sessionId);
  revalidatePath("/[lang]/account", "page");
  return { ok: true };
}

export async function signOutEverywhereElse(): Promise<ActionState & { count?: number }> {
  const user = await actionUser();
  const count = await revokeOtherDevices(user.id, user.sessionId);
  revalidatePath("/[lang]/account", "page");
  return { ok: true, count };
}

const Guardian = z.object({ guardianEmail: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন")]) });

export async function saveGuardian(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser();
  const parsed = Guardian.safeParse({ guardianEmail: String(form.get("guardianEmail") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const guardianEmail = parsed.data.guardianEmail || null;
  if (guardianEmail === user.email.toLowerCase()) return { fieldErrors: { guardianEmail: "নিজের ইমেইল নয়, অভিভাবকের ইমেইল দিন" } };
  await db
    .insert(profiles)
    .values({ userId: user.id, guardianEmail })
    .onConflictDoUpdate({ target: profiles.userId, set: { guardianEmail, updatedAt: new Date() } });
  revalidatePath("/[lang]/account", "page");
  return { ok: true };
}

/**
 * Delete my account: a reason, then the password (or, for Google-only accounts, the e-mail
 * typed again on a session from the last 24 hours). Staff accounts are removed by an admin.
 */
export async function deleteMyAccount(input: { reason: string; note: string; password: string; confirmEmail: string }): Promise<ActionState> {
  const user = await actionUser();
  if (roleAtLeast(user.actualRole, "teacher")) return { error: "staff" };
  const reason = z.enum(DELETE_REASONS).safeParse(input.reason);
  if (!reason.success) return { error: "invalid" };
  const accs = await db.select({ providerId: accounts.providerId }).from(accounts).where(eq(accounts.userId, user.id));
  if (accs.some((a) => a.providerId === "credential")) {
    const ok = await getAuth()
      .api.verifyPassword({ body: { password: input.password }, headers: await headers() })
      .then(() => true)
      .catch(() => false);
    if (!ok) return { error: "password" };
  } else {
    const [s] = await db.select({ createdAt: sessions.createdAt }).from(sessions).where(eq(sessions.id, user.sessionId));
    if (input.confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) return { error: "email" };
    if (!s || Date.now() - s.createdAt.getTime() > 24 * 3600_000) return { error: "fresh" };
  }
  const [p] = await db.select({ avatarKey: profiles.avatarKey }).from(profiles).where(eq(profiles.userId, user.id));
  await deleteAccount(user.id, reason.data, input.note.trim() || null);
  if (p?.avatarKey) await deleteObject("public", p.avatarKey).catch(() => {});
  (await cookies()).delete(ACCOUNT_HINT_COOKIE);
  return { ok: true };
}

/* ---------------------------------------------------------------- onboarding */

const INTEREST = /^[a-z0-9-]{2,40}$/;
const Onboarding = z.object({
  accountType: z.enum(["general", "student", "teacher"]),
  levelSlug: z.string().regex(INTEREST).nullable(),
  groupSlug: z.enum(["science", "commerce", "humanities"]).nullable(),
  interests: z.array(z.string().regex(INTEREST)).max(20),
  // Study plan (all optional).
  subjectSlugs: z.array(z.string().regex(INTEREST)).max(30).optional(),
  goal: z.enum(["board", "admission", "job", "skills", "explore", "teach"]).nullable().optional(),
  targetExamAt: z.iso.date().nullable().optional(),
  dailyMinutes: z.number().int().min(10).max(600).nullable().optional(),
  studyTime: z.enum(["morning", "noon", "evening", "night"]).nullable().optional(),
});

export async function saveOnboarding(input: z.input<typeof Onboarding>): Promise<ActionState> {
  const user = await actionUser();
  const parsed = Onboarding.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const d = parsed.data;
  const student = d.accountType === "student";
  const teacher = d.accountType === "teacher";
  // An exam date only makes sense in the future (up to five years ahead).
  const today = new Date(Date.now() + 6 * 3600_000).toISOString().slice(0, 10);
  const far = new Date(Date.now() + 5 * 365 * 86_400_000).toISOString().slice(0, 10);
  const date = d.targetExamAt && d.targetExamAt >= today && d.targetExamAt <= far ? d.targetExamAt : null;
  const values = {
    accountType: d.accountType,
    // Teachers keep the class they teach for (their exams and subjects come first).
    levelSlug: student || teacher ? d.levelSlug : null,
    groupSlug: student ? d.groupSlug : null,
    interests: [...new Set(d.interests)],
    subjectSlugs: student || teacher ? [...new Set(d.subjectSlugs ?? [])] : [],
    goal: d.goal ?? null,
    targetExamAt: student ? date : null,
    dailyMinutes: d.dailyMinutes ?? null,
    studyTime: d.studyTime ?? null,
    onboardedAt: new Date(),
    updatedAt: new Date(),
  };
  await db
    .insert(profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: values });
  await setOnboarded(user.id);
  revalidatePath("/[lang]/dashboard", "page");
  revalidatePath("/[lang]/me", "page");
  return { ok: true };
}

/** "Not now": don't ask again on every sign-in (the dashboard keeps a small reminder). */
export async function skipOnboarding(): Promise<ActionState> {
  const user = await actionUser();
  await db
    .insert(profiles)
    .values({ userId: user.id, onboardedAt: new Date() })
    .onConflictDoUpdate({ target: profiles.userId, set: { onboardedAt: new Date() } });
  await setOnboarded(user.id);
  return { ok: true };
}
