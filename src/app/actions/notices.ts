"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { dhakaToday } from "@/lib/circulars/rules";
import { db } from "@/lib/db";
import { notices, specialDays } from "@/lib/db/schema";
import { forgetStrip } from "@/lib/notices";
import { NOTICE_KINDS, NOTICE_STATUSES, noticeSlug, safeLink, validMonthDay } from "@/lib/notices/rules";

const opt = (max: number) => z.string().trim().max(max).default("");
const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || safeLink(v), "Use a site path like /exams or a full https:// link")
  .transform((v) => v || null);
const day = z.union([z.iso.date(), z.literal("")]).transform((v) => v || null);
const flag = z.union([z.literal("on"), z.literal("")]).default("").transform((v) => v === "on");
const uuid = z.union([z.uuid(), z.literal("")]).transform((v) => v || null);

/** The strip is in every page's layout, so a change refreshes every cached page. */
function refresh() {
  forgetStrip();
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

const NoticeInput = z.object({
  id: uuid,
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes").max(80).default(""),
  kind: z.enum(NOTICE_KINDS),
  titleBn: z.string().trim().min(4, "Add the Bangla title").max(200),
  titleEn: opt(200).transform((v) => v || null),
  bodyBn: opt(10000),
  bodyEn: opt(10000),
  linkUrl: link,
  fileKey: z.string().trim().max(300).transform((v) => v || null),
  pinned: flag,
  banner: flag,
  bannerUntil: day,
  status: z.enum(NOTICE_STATUSES),
});

/** Create or update a notice (editor+). */
export async function saveNotice(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = NoticeInput.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: nid, slug: wanted, ...v } = parsed.data;
  let slug = wanted || noticeSlug(v.titleEn ?? "", dhakaToday());
  for (let i = 2; i < 100; i++) {
    const [taken] = await db
      .select({ id: notices.id })
      .from(notices)
      .where(and(eq(notices.slug, slug), nid ? ne(notices.id, nid) : undefined));
    if (!taken) break;
    if (wanted) return { fieldErrors: { slug: "Another notice uses this address" } };
    slug = `${slug.replace(/-\d+$/, "")}-${i}`;
  }
  const now = new Date();
  if (nid) {
    const [old] = await db.select({ publishedAt: notices.publishedAt }).from(notices).where(eq(notices.id, nid));
    if (!old) return { error: "That notice no longer exists." };
    await db
      .update(notices)
      .set({ ...v, slug, updatedAt: now, publishedAt: v.status === "published" ? (old.publishedAt ?? now) : old.publishedAt })
      .where(eq(notices.id, nid));
    await logActivity(user.id, "notice.update", { type: "notice", id: nid }, { status: v.status, banner: v.banner });
    refresh();
    return { ok: true, id: nid };
  }
  const [row] = await db
    .insert(notices)
    .values({ ...v, slug, createdBy: user.id, publishedAt: v.status === "published" ? now : null })
    .returning({ id: notices.id });
  await logActivity(user.id, "notice.create", { type: "notice", id: row.id }, { status: v.status, banner: v.banner });
  refresh();
  return { ok: true, id: row.id };
}

/** Delete a notice (editor+). */
export async function removeNotice(nid: string): Promise<{ ok: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(nid).success) return { ok: false };
  const gone = await db.delete(notices).where(eq(notices.id, nid)).returning({ id: notices.id });
  if (gone.length) await logActivity(user.id, "notice.delete", { type: "notice", id: nid });
  refresh();
  return { ok: gone.length > 0 };
}

const DayInput = z
  .object({
    id: uuid,
    month: z.coerce.number().int(),
    day: z.coerce.number().int(),
    year: z.union([z.coerce.number().int().min(2024).max(2100), z.literal("")]).transform((v) => (v === "" ? null : v)),
    titleBn: z.string().trim().min(2, "Add the Bangla name").max(120),
    titleEn: opt(120),
    quoteBn: opt(300),
    quoteEn: opt(300),
    quoteBy: opt(80),
    quoteByEn: opt(80),
    linkUrl: link,
    hidden: flag,
  })
  .refine((v) => validMonthDay(v.month, v.day), { message: "No such date", path: ["day"] });

/** Create or update a special day (editor+). */
export async function saveSpecialDay(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = DayInput.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: did, ...v } = parsed.data;
  let id = did;
  if (did) {
    const done = await db.update(specialDays).set({ ...v, updatedAt: new Date() }).where(eq(specialDays.id, did)).returning({ id: specialDays.id });
    if (!done.length) return { error: "That day no longer exists." };
    await logActivity(user.id, "special_day.update", { type: "special_day", id: did }, { date: `${v.month}-${v.day}`, hidden: v.hidden });
  } else {
    const [row] = await db.insert(specialDays).values(v).returning({ id: specialDays.id });
    id = row.id;
    await logActivity(user.id, "special_day.create", { type: "special_day", id: row.id }, { date: `${v.month}-${v.day}` });
  }
  refresh();
  return { ok: true, id: id ?? undefined };
}

/** Delete a special day (editor+). Hiding keeps it for next year instead. */
export async function removeSpecialDay(did: string): Promise<{ ok: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(did).success) return { ok: false };
  const gone = await db.delete(specialDays).where(eq(specialDays.id, did)).returning({ id: specialDays.id });
  if (gone.length) await logActivity(user.id, "special_day.delete", { type: "special_day", id: did });
  refresh();
  return { ok: gone.length > 0 };
}
