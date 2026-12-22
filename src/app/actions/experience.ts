"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { joinFields, requestLocale, screenFor } from "@/lib/moderation";
import { deleteExperience, EXPERIENCE_KINDS, saveExperience } from "@/lib/profile/experience";

const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const Input = z
  .object({
    id: z.string().uuid().nullable(),
    title: z.string().trim().min(2).max(100),
    org: z.string().trim().min(2).max(120),
    kind: z.enum(EXPERIENCE_KINDS),
    location: z.string().trim().max(100).nullable(),
    startsOn: Month,
    endsOn: Month.nullable(),
    description: z.string().trim().max(1500).nullable(),
  })
  .refine((v) => !v.endsOn || v.endsOn >= v.startsOn, { path: ["endsOn"], message: "order" });

export type ExperienceResult = { ok: true } | { ok: false; error: "login" | "invalid" | "order" | "limit" | "screen"; message?: string };

/** Add or change an experience on one's own profile (screened like the rest of the public profile). */
export async function saveExperienceAction(raw: z.input<typeof Input>): Promise<ExperienceResult> {
  const u = await getSessionUser();
  if (!u) return { ok: false, error: "login" };
  const p = Input.safeParse(raw);
  if (!p.success) return { ok: false, error: p.error.issues.some((i) => i.message === "order") ? "order" : "invalid" };
  const { id, ...d } = p.data;
  const check = await screenFor(u, "profile", joinFields(d.title, d.org, d.location ?? "", d.description ?? ""), await requestLocale());
  if (!check.ok) return { ok: false, error: "screen", message: check.error };
  const done = await saveExperience(u.id, id, { ...d, location: d.location || null, description: d.description || null });
  if (!done) return { ok: false, error: id ? "invalid" : "limit" };
  revalidatePath("/[lang]/u/[slug]", "page");
  return { ok: true };
}

export async function deleteExperienceAction(id: string): Promise<{ ok: boolean }> {
  const u = await getSessionUser();
  if (!u || !z.string().uuid().safeParse(id).success) return { ok: false };
  const ok = await deleteExperience(u.id, id);
  if (ok) revalidatePath("/[lang]/u/[slug]", "page");
  return { ok };
}
