"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { getSessionUser } from "@/lib/auth/session";
import { rateLimited } from "@/lib/edge";
import { screenFor } from "@/lib/moderation";
import { notify } from "@/lib/community/notify";
import { applyTuition, createTuition, decideApplication, setTuitionHidden, setTuitionStatus, updateTuition, withdrawApplication, type TuitionError } from "@/lib/tutors/tuition";
import { setting } from "@/lib/settings";
import { APP_STATUSES, ApplyInput, TuitionInput } from "@/lib/tutors/tuition-rules";

/*
 * Tuition posts: members post and manage their own; verified tutors apply; editors hide (logged).
 */

type Result = { ok: true; id?: string } | { ok?: false; error: string; field?: string };
const L = (l: string) => (l === "en" ? "en" : "bn") as "bn" | "en";

const MSG: Record<TuitionError | "login" | "invalid" | "phone" | "salary" | "subjects" | "levelSlug" | "district" | "daysPerWeek" | "bad_words", { bn: string; en: string }> = {
  login: { bn: "আগে লগইন করুন।", en: "Please log in first." },
  invalid: { bn: "কিছু তথ্য বাকি বা ঠিক নেই।", en: "Something is missing or wrong." },
  phone: { bn: "সঠিক মোবাইল নম্বর দিন (০১XXXXXXXXX)।", en: "Enter a valid mobile number (01XXXXXXXXX)." },
  salary: { bn: "মাসিক বেতন ৫০০ থেকে ২,০০,০০০ টাকার মধ্যে দিন।", en: "Enter a monthly salary between ৳500 and ৳200,000." },
  subjects: { bn: "অন্তত একটি বিষয় দিন।", en: "Add at least one subject." },
  levelSlug: { bn: "শ্রেণি বেছে নিন।", en: "Pick a class." },
  district: { bn: "জেলা বেছে নিন।", en: "Pick a district." },
  daysPerWeek: { bn: "সপ্তাহে কত দিন, বেছে নিন।", en: "Pick days per week." },
  bad_words: { bn: "অশালীন শব্দ বাদ দিয়ে লিখুন।", en: "Please remove the offensive words." },
  limit: { bn: `একসাথে সর্বোচ্চ {n}টি খোলা পোস্ট রাখা যায় — পুরনো একটি বন্ধ করুন।`, en: `You can keep up to {n} open posts — close an old one first.` },
  not_found: { bn: "পোস্টটি পাওয়া যায়নি।", en: "Post not found." },
  forbidden: { bn: "এটি করার অনুমতি নেই।", en: "You can't do that." },
  not_open: { bn: "এই টিউশনে আর আবেদন নেওয়া হচ্ছে না।", en: "This tuition is no longer taking applications." },
  own: { bn: "নিজের পোস্টে আবেদন করা যায় না।", en: "You can't apply to your own post." },
  not_verified: { bn: "আবেদন করতে আগে যাচাই করা টিউটর হতে হবে।", en: "Only verified tutors can apply." },
  gender: { bn: "অভিভাবক অন্য লিঙ্গের টিউটর চেয়েছেন।", en: "The parent asked for a tutor of another gender." },
  duplicate: { bn: "এই পোস্টে আগেই আবেদন করেছেন।", en: "You already applied to this post." },
  rate: { bn: "আজ অনেক আবেদন হয়েছে — কাল আবার চেষ্টা করুন।", en: "That's a lot of applications today — try again tomorrow." },
  status: { bn: "এই অবস্থায় এটি করা যায় না।", en: "That isn't possible right now." },
};
const fail = (code: keyof typeof MSG, locale: string, field?: string): Result => ({ error: MSG[code][L(locale)], field });
/** A tuition error; the open-post limit message names the current limit. */
const failTuition = async (code: TuitionError, locale: string): Promise<Result> =>
  code === "limit" ? { error: MSG.limit[L(locale)].replace("{n}", String(await setting("tuition.openLimit"))) } : fail(code, locale);

export async function saveTuition(id: string | null, input: unknown, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (await rateLimited("normal", `tuition:${me.id}`)) return fail("rate", locale);
  const p = TuitionInput.safeParse(input);
  if (!p.success) {
    const field = String(p.error.issues[0]?.path[0] ?? "");
    return fail((field in MSG ? field : "invalid") as keyof typeof MSG, locale, field);
  }
  const mod = await screenFor(me, "tuition", `${p.data.requirements}
${p.data.area}
${p.data.time}
${p.data.subjects.join(", ")}`, locale);
  if (!mod.ok) return { error: mod.error, field: "requirements" };
  if (id && !z.uuid().safeParse(id).success) return fail("not_found", locale);
  const r = id ? await updateTuition(me.id, id, p.data) : await createTuition(me.id, p.data);
  if (!r.ok) return failTuition(r.error, locale);
  revalidatePath("/[lang]/tuition", "page");
  return { ok: true, id: r.id };
}

export async function changeTuition(id: string, action: "close" | "filled" | "reopen" | "renew", locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (!z.uuid().safeParse(id).success || !["close", "filled", "reopen", "renew"].includes(action)) return fail("invalid", locale);
  const r = await setTuitionStatus(me.id, id, action);
  if (!r.ok) return failTuition(r.error, locale);
  revalidatePath(`/${L(locale)}/tuition/${id}`);
  return { ok: true };
}

export async function applyToTuition(postId: string, input: unknown, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (!z.uuid().safeParse(postId).success) return fail("not_found", locale);
  if (await rateLimited("normal", `tuition-apply:${me.id}`)) return fail("rate", locale);
  const p = ApplyInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.path[0] === "phone" ? "phone" : "invalid", locale, String(p.error.issues[0]?.path[0] ?? ""));
  const mod = await screenFor(me, "message", p.data.message, locale);
  if (!mod.ok) return { error: mod.error, field: "message" };
  const r = await applyTuition(me, postId, p.data, L(locale));
  if (!r.ok) return failTuition(r.error, locale);
  revalidatePath(`/${L(locale)}/tuition/${postId}`);
  return { ok: true };
}

export async function withdrawFromTuition(postId: string, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  if (!z.uuid().safeParse(postId).success) return fail("not_found", locale);
  await withdrawApplication(me.id, postId);
  revalidatePath(`/${L(locale)}/tuition/${postId}`);
  return { ok: true };
}

export async function decideTuitionApplication(appId: string, to: string, locale: string): Promise<Result> {
  const me = await getSessionUser();
  if (!me) return fail("login", locale);
  const status = z.enum(APP_STATUSES).safeParse(to);
  if (!z.uuid().safeParse(appId).success || !status.success) return fail("invalid", locale);
  const r = await decideApplication(me.id, appId, status.data, L(locale));
  if (!r.ok) return failTuition(r.error, locale);
  return { ok: true };
}

// ── Staff ────────────────────────────────────────────────────────────────────

export async function moderateTuition(id: string, hidden: boolean, reason?: string): Promise<Result> {
  const me = await actionUser("editor");
  if (!z.uuid().safeParse(id).success) return { error: "invalid" };
  const row = await setTuitionHidden(id, hidden);
  if (!row) return { error: "not found" };
  await logActivity(me.id, hidden ? "tuition.hide" : "tuition.unhide", { type: "tuition", id }, { reason: reason || undefined });
  if (hidden)
    await notify(row.authorId, {
      kind: "system",
      title: "আপনার একটি টিউশন পোস্ট নিয়ম ভাঙার কারণে লুকানো হয়েছে।",
      body: reason?.slice(0, 200) || null,
      email: { title: "One of your tuition posts was hidden", body: reason?.slice(0, 200) || "It broke the community rules. You can review your posts from the tuition page." },
      href: "/tuition/mine",
    });
  revalidatePath("/[lang]/tuition", "page");
  return { ok: true };
}
