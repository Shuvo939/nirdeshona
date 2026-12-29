"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { NOT_TOLD, tellPages } from "@/lib/course-kit/renew";
import { db } from "@/lib/db";
import { AUDIENCES, courses, packages } from "@/lib/db/schema";

const whole = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v?.trim() ? Number(v) : null))
    .pipe(z.number().int().min(1).max(max).nullable());
// The last day counts whole, in Dhaka time.
const until = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? new Date(`${v.trim()}T23:59:59+06:00`) : null))
  .refine((d) => !d || !Number.isNaN(d.getTime()), "Not a date");
const Length = { length: z.enum(["days", "until", "forever"]), accessDays: whole(3650), accessUntil: until };
type Len = { length: "days" | "until" | "forever"; accessDays: number | null; accessUntil: Date | null };

/** The chosen way only: some days, until a date, or for good. */
function lengthOf(v: Len): { accessDays: number | null; accessUntil: Date | null } | { error: ActionState } {
  if (v.length === "days") return v.accessDays ? { accessDays: v.accessDays, accessUntil: null } : { error: { fieldErrors: { accessDays: "How many days?" } } };
  if (v.length === "until") return v.accessUntil && v.accessUntil > new Date() ? { accessDays: null, accessUntil: v.accessUntil } : { error: { fieldErrors: { accessUntil: "A day in the future" } } };
  return { accessDays: null, accessUntil: null };
}

const Package = z.object({
  id: z.uuid().optional().or(z.literal("").transform(() => undefined)),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Small letters, numbers and dashes").max(60),
  audience: z.enum(AUDIENCES),
  nameBn: z.string().trim().min(2).max(80),
  nameEn: z.string().trim().min(2).max(80),
  textBn: z.string().trim().max(300).transform((v) => v || null),
  textEn: z.string().trim().max(300).transform((v) => v || null),
  priceBdt: whole(1_000_000),
  proDays: z.coerce.number().int().min(0).max(366),
  credits: z.coerce.number().int().min(0).max(100_000),
  sort: z.coerce.number().int().min(0).max(1000).default(0),
  active: z.string().optional(),
  ...Length,
});

function refresh() {
  revalidatePath("/[lang]/pricing", "page");
  revalidatePath("/[lang]/admin/packages", "page");
}

/** Make or change a package. What people already bought or asked for keeps what it was sold as. */
export async function savePackage(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const v = Package.safeParse(Object.fromEntries(form));
  if (!v.success) return { fieldErrors: fieldErrors(v.error.issues) };
  const { id, active, length, accessDays, accessUntil, ...rest } = v.data;
  const len = lengthOf({ length, accessDays, accessUntil });
  if ("error" in len) return len.error;
  const courseIds = [...new Set(form.getAll("courseIds").map(String))].filter((x) => z.uuid().safeParse(x).success).slice(0, 30);
  if (!courseIds.length && !rest.proDays) return { error: "Put at least one course or some days of Pro in it." };
  if (courseIds.length) {
    const found = await db.select({ id: courses.id }).from(courses).where(inArray(courses.id, courseIds));
    if (found.length !== courseIds.length) return { error: "One of the courses is gone. Reload the page." };
  }
  const values = { ...rest, ...len, courseIds, active: active === "on", updatedAt: new Date() };
  const [same] = await db.select({ id: packages.id }).from(packages).where(eq(packages.slug, rest.slug));
  if (same && same.id !== id) return { fieldErrors: { slug: "Another package has this address" } };
  const [row] = id ? await db.update(packages).set(values).where(eq(packages.id, id)).returning({ id: packages.id }) : await db.insert(packages).values(values).returning({ id: packages.id });
  if (!row) return { error: "not_found" };
  await logActivity(me.id, "package.save", { type: "package", id: row.id }, { slug: rest.slug, priceBdt: rest.priceBdt, courses: courseIds.length, proDays: rest.proDays, active: values.active });
  refresh();
  return { ok: true, id: row.id };
}

const Price = z.object({ id: z.uuid(), access: z.enum(["free", "mixed", "pro"]), priceBdt: whole(1_000_000), compareBdt: whole(1_000_000), ...Length });

/** What one course costs on its own and how long it stays open. */
export async function saveCoursePrice(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const v = Price.safeParse(Object.fromEntries(form));
  if (!v.success) return { fieldErrors: fieldErrors(v.error.issues) };
  const len = lengthOf(v.data);
  if ("error" in len) return len.error;
  const { id, access, priceBdt, compareBdt } = v.data;
  const [row] = await db.update(courses).set({ access, priceBdt, compareBdt, ...len, updatedAt: new Date() }).where(eq(courses.id, id)).returning({ slug: courses.slug, builtin: courses.builtin });
  if (!row) return { error: "not_found" };
  await logActivity(me.id, "course.price", { type: "course", id }, { access, priceBdt, days: len.accessDays, until: len.accessUntil?.toISOString() ?? null });
  const told = await tellPages(row.builtin);
  refresh();
  revalidatePath("/[lang]/courses/[slug]", "page");
  revalidatePath("/[lang]/courses", "page");
  return told ? { ok: true } : { error: NOT_TOLD };
}
