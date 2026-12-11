"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { notify } from "@/lib/community/notify";
import { db } from "@/lib/db";
import { userBadges, users } from "@/lib/db/schema";

/* Admin-awarded badges (Step 9): shown on the member's profile and points page. */

const Award = z.object({
  userId: z.string().min(1).max(80),
  labelBn: z.string().trim().min(2, "Name the badge in Bangla").max(40),
  labelEn: z.string().trim().min(2, "Name the badge in English").max(40),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => v || null),
});

export async function awardBadge(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("admin");
  const d = Award.safeParse(Object.fromEntries(form));
  if (!d.success) return { fieldErrors: fieldErrors(d.error.issues) };
  const [u] = await db.select({ id: users.id, locale: users.locale }).from(users).where(eq(users.id, d.data.userId));
  if (!u) return { error: "User not found" };
  const [row] = await db.insert(userBadges).values({ ...d.data, awardedBy: me.id }).returning({ id: userBadges.id });
  await logActivity(me.id, "badge.award", { type: "user", id: u.id }, { badge: d.data.labelEn });
  const en = u.locale === "en";
  await notify(u.id, {
    kind: "system",
    title: en ? `You received a badge: ${d.data.labelEn}` : `আপনি একটি ব্যাজ পেয়েছেন: ${d.data.labelBn}`,
    body: d.data.note,
    email: { title: `You received a badge: ${d.data.labelEn}`, body: d.data.note || "The Nirdeshona team awarded you a new badge. It now shows on your profile." },
    href: "/dashboard/points",
  });
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true, id: row.id };
}

export async function removeBadge(userId: string, badgeId: string): Promise<ActionState> {
  const me = await actionUser("admin");
  if (!z.uuid().safeParse(badgeId).success) return { error: "invalid" };
  const [row] = await db
    .delete(userBadges)
    .where(and(eq(userBadges.id, badgeId), eq(userBadges.userId, userId)))
    .returning({ label: userBadges.labelEn });
  if (row) await logActivity(me.id, "badge.remove", { type: "user", id: userId }, { badge: row.label });
  revalidatePath("/[lang]/admin/users/[id]", "page");
  return { ok: true };
}
