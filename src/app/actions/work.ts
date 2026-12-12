"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { jobApplications, openings } from "@/lib/db/schema";
import { APPLICATION_STATUSES, AREAS, KINDS, OPENING_STATUSES, openingSlug } from "@/lib/work/rules";

const opt = (max: number) => z.string().trim().max(max).default("");
const uuid = z.union([z.uuid(), z.literal("")]).transform((v) => v || null);

function pages() {
  revalidatePath("/[lang]/work-with-us", "layout");
  revalidatePath("/[lang]/admin/openings", "layout");
  revalidatePath("/[lang]/admin/applications", "layout");
}

const OpeningInput = z.object({
  id: uuid,
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes").max(80).default(""),
  titleBn: z.string().trim().min(3, "Add the Bangla title").max(120),
  titleEn: opt(120),
  area: z.enum(AREAS),
  kind: z.enum(KINDS),
  location: opt(80),
  summaryBn: z.string().trim().min(20, "Say what the work is and who you look for").max(6000),
  summaryEn: opt(6000),
  applyUntil: z.union([z.iso.date(), z.literal("")]).transform((v) => v || null),
  status: z.enum(OPENING_STATUSES),
  sort: z.coerce.number().int().min(0).max(999).default(0),
});

/** Create or update an opening (admin). */
export async function saveOpening(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("admin");
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = OpeningInput.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: oid, slug: wanted, ...v } = parsed.data;
  let slug = wanted || openingSlug(v.titleEn);
  for (let i = 2; i < 100; i++) {
    const [taken] = await db
      .select({ id: openings.id })
      .from(openings)
      .where(and(eq(openings.slug, slug), oid ? ne(openings.id, oid) : undefined));
    if (!taken) break;
    if (wanted) return { fieldErrors: { slug: "Another opening uses this address" } };
    slug = `${slug.replace(/-\d+$/, "")}-${i}`;
  }
  if (oid) {
    const done = await db.update(openings).set({ ...v, slug, updatedAt: new Date() }).where(eq(openings.id, oid)).returning({ id: openings.id });
    if (!done.length) return { error: "That opening no longer exists." };
    await logActivity(user.id, "opening.update", { type: "opening", id: oid }, { status: v.status });
    pages();
    return { ok: true, id: oid };
  }
  const [row] = await db.insert(openings).values({ ...v, slug, createdBy: user.id }).returning({ id: openings.id });
  await logActivity(user.id, "opening.create", { type: "opening", id: row.id }, { status: v.status });
  pages();
  return { ok: true, id: row.id };
}

/** Delete an opening nobody applied to; otherwise close it (its applications stay). */
export async function removeOpening(oid: string): Promise<{ ok: boolean; closed?: boolean }> {
  const user = await actionUser("admin");
  if (!z.uuid().safeParse(oid).success) return { ok: false };
  const [applied] = await db.select({ id: jobApplications.id }).from(jobApplications).where(eq(jobApplications.openingId, oid)).limit(1);
  if (applied) {
    await db.update(openings).set({ status: "closed", updatedAt: new Date() }).where(eq(openings.id, oid));
    await logActivity(user.id, "opening.close", { type: "opening", id: oid });
    pages();
    return { ok: true, closed: true };
  }
  const gone = await db.delete(openings).where(eq(openings.id, oid)).returning({ id: openings.id });
  if (gone.length) await logActivity(user.id, "opening.delete", { type: "opening", id: oid });
  pages();
  return { ok: gone.length > 0 };
}

const ReviewInput = z.object({ id: z.uuid(), status: z.enum(APPLICATION_STATUSES), notes: opt(4000) });

/** Set an application's status and the team's private notes (admin). */
export async function reviewApplication(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("admin");
  const parsed = ReviewInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id, ...v } = parsed.data;
  const done = await db.update(jobApplications).set({ ...v, updatedAt: new Date() }).where(eq(jobApplications.id, id)).returning({ id: jobApplications.id });
  if (!done.length) return { error: "That application no longer exists." };
  await logActivity(user.id, "application.review", { type: "job_application", id }, { status: v.status });
  pages();
  return { ok: true };
}

/** Delete an application and the personal data in it (admin). */
export async function removeApplication(id: string): Promise<{ ok: boolean }> {
  const user = await actionUser("admin");
  if (!z.uuid().safeParse(id).success) return { ok: false };
  const gone = await db.delete(jobApplications).where(eq(jobApplications.id, id)).returning({ id: jobApplications.id });
  if (gone.length) await logActivity(user.id, "application.delete", { type: "job_application", id });
  pages();
  return { ok: gone.length > 0 };
}
