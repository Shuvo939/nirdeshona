"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { media, profiles, users } from "@/lib/db/schema";
import { deleteObject } from "@/lib/storage/r2";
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
});

const blank = (s?: string) => (s && s.length ? s : null);

export async function saveProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser();
  const parsed = Profile.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  await db.update(users).set({ name: d.name, updatedAt: new Date() }).where(eq(users.id, user.id));
  const values = { bio: blank(d.bio), institution: blank(d.institution), levelSlug: blank(d.levelSlug), district: blank(d.district), phone: blank(d.phone), updatedAt: new Date() };
  await db
    .insert(profiles)
    .values({ userId: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.userId, set: values });
  revalidatePath("/[lang]/account", "page");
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
  return { ok: true };
}
