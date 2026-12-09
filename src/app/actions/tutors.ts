"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { getSessionUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";
import { rateLimited } from "@/lib/edge";
import { joinFields, screenFor } from "@/lib/moderation";
import { deleteMyReview, getMyTutor, saveTutor, setReviewStatus, setTutorStatus, upsertReview } from "@/lib/tutors";
import { canMove, needsReason, ReviewInput, TUTOR_STATUSES, TutorInput, type TutorStatus } from "@/lib/tutors/rules";

/*
 * Ni Tutor: members register and review; editors verify tutors and moderate reviews (logged).
 */

type Result = { ok: true; code?: string; status?: string } | { ok?: false; error: string; field?: string };
const L = (l: string) => (l === "en" ? "en" : "bn") as "bn" | "en";

const MSG = {
  login: { bn: "আগে লগইন করুন।", en: "Please log in first." },
  rate: { bn: "একটু ধীরে — কিছুক্ষণ পরে আবার চেষ্টা করুন।", en: "Slow down a little — try again shortly." },
  invalid: { bn: "কিছু তথ্য বাকি বা ঠিক নেই।", en: "Something is missing or wrong." },
  headline: { bn: "এক লাইনের পরিচয় ১০–১২০ অক্ষরে লিখুন।", en: "Write a one-line intro of 10–120 characters." },
  subjects: { bn: "অন্তত একটি বিষয় দিন।", en: "Add at least one subject." },
  levels: { bn: "কোন শ্রেণি পড়ান, অন্তত একটি বেছে নিন।", en: "Pick at least one class you teach." },
  mediums: { bn: "মাধ্যম বেছে নিন।", en: "Pick a medium." },
  modes: { bn: "কীভাবে পড়ান, বেছে নিন।", en: "Pick how you teach." },
  district: { bn: "জেলা বেছে নিন।", en: "Pick a district." },
  education: { bn: "শিক্ষাগত যোগ্যতা লিখুন।", en: "Add your education." },
  feeMax: { bn: "সর্বোচ্চ বেতন সর্বনিম্নের চেয়ে কম হতে পারে না।", en: "The highest fee can't be below the lowest." },
  docKey: { bn: "যাচাইয়ের কাগজটি আবার আপলোড করুন।", en: "Please upload the document again." },
  doc_required: { bn: "যাচাইয়ের জন্য পরিচয়পত্র বা স্টুডেন্ট আইডির ছবি দিন।", en: "Add a photo of your ID or student card for verification." },
  not_found: { bn: "টিউটর পাওয়া যায়নি।", en: "Tutor not found." },
  self: { bn: "নিজেকে রিভিউ দেওয়া যায় না।", en: "You can't review yourself." },
  new_account: { bn: "নতুন অ্যাকাউন্ট থেকে ৩ দিন পরে রিভিউ দেওয়া যাবে।", en: "New accounts can review after 3 days." },
  rating: { bn: "১ থেকে ৫ তারার মধ্যে বেছে নিন।", en: "Pick 1 to 5 stars." },
} as const;
type Code = keyof typeof MSG;
const fail = (code: Code, locale: string, field?: string): Result => ({ error: MSG[code][L(locale)], field });

/** Register as a tutor, or edit the profile. A new tutor must add a verification document. */
export async function saveTutorProfile(input: unknown, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (await rateLimited("normal", `tutor:${me.id}`)) return fail("rate", locale);
  const p = TutorInput.safeParse(input);
  if (!p.success) {
    const field = String(p.error.issues[0]?.path[0] ?? "");
    return fail((field in MSG ? field : "invalid") as Code, locale, field);
  }
  const mod = await screenFor(me, "profile", joinFields(p.data.headline, p.data.about, p.data.education, p.data.areas, p.data.subjects.join(", ")), locale);
  if (!mod.ok) return { error: mod.error, field: "about" };
  const current = await getMyTutor(me.id);
  if (!p.data.docKey && !current?.docKey) return fail("doc_required", locale, "docKey");
  // The document must be one this person uploaded (keys are random, but never trust the form).
  if (p.data.docKey && p.data.docKey !== current?.docKey) {
    const [own] = await db.select({ id: media.id }).from(media).where(and(eq(media.key, p.data.docKey), eq(media.uploadedBy, me.id), eq(media.bucket, "private")));
    if (!own) return fail("docKey", locale, "docKey");
  }
  const data = { ...p.data, docKey: p.data.docKey ?? current?.docKey ?? null };
  const r = await saveTutor(me.id, data);
  revalidatePath("/[lang]/tutors", "page");
  return { ok: true, code: r.code, status: r.status };
}

export async function reviewTutor(code: string, input: unknown, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (await rateLimited("normal", `tutor-review:${me.id}`)) return fail("rate", locale);
  const p = ReviewInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.path[0] === "rating" ? "rating" : "invalid", locale);
  const mod = await screenFor(me, "review", p.data.body, locale);
  if (!mod.ok) return { error: mod.error, field: "body" };
  const r = await upsertReview(me, code, p.data, L(locale));
  if (!r.ok) return fail(r.error, locale);
  revalidatePath(`/${L(locale)}/tutors/${code}`);
  return { ok: true };
}

export async function removeTutorReview(code: string, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  await deleteMyReview(me.id, code);
  revalidatePath(`/${L(locale)}/tutors/${code}`);
  return { ok: true };
}

// ── Staff ────────────────────────────────────────────────────────────────────

const Decide = z.object({ userId: z.string().min(1).max(80), to: z.enum(TUTOR_STATUSES), reason: z.string().trim().max(500).default(""), from: z.enum(TUTOR_STATUSES) });

export async function decideTutor(input: z.input<typeof Decide>): Promise<Result> {
  const me = await actionUser("editor");
  const p = Decide.safeParse(input);
  if (!p.success) return { error: "invalid" };
  const { userId, to, from, reason } = p.data;
  if (!canMove(from, to)) return { error: `Can't move a ${from} tutor to ${to}.` };
  if (needsReason(to) && !reason) return { error: "Write a reason — the tutor will see it." };
  const current = await getMyTutor(userId);
  if (!current || current.status !== from) return { error: "The status changed meanwhile — reload the page." };
  const row = await setTutorStatus(userId, me.id, to as TutorStatus, reason || null, "bn");
  if (!row) return { error: "not found" };
  await logActivity(me.id, `tutor.${to}`, { type: "tutor", id: userId }, { from, reason: reason || undefined, code: row.code });
  revalidatePath("/[lang]/tutors", "page");
  revalidatePath("/[lang]/admin/tutors", "page");
  return { ok: true, status: to };
}

export async function moderateTutorReview(id: string, status: "visible" | "hidden"): Promise<Result> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success || !["visible", "hidden"].includes(status)) return { error: "invalid" };
  const r = await setReviewStatus(id, status);
  if (!r) return { error: "not found" };
  await logActivity(me.id, `tutor_review.${status === "hidden" ? "hide" : "show"}`, { type: "tutor_review", id }, { tutorId: r.tutorId });
  return { ok: true };
}
