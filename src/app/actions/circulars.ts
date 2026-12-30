"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, fieldErrors, type ActionState } from "@/lib/auth/action";
import { toggleFollow } from "@/lib/circulars";
import { CIRCULAR_KINDS, CIRCULAR_STATUSES, circularSlug, dhakaToday } from "@/lib/circulars/rules";
import { db } from "@/lib/db";
import { circularFollows, circulars } from "@/lib/db/schema";
import { readWant, safeName, type Papers } from "@/lib/tools/pack/model";

const day = z.union([z.iso.date(), z.literal("")]).transform((v) => v || null);
const opt = (max: number) => z.string().trim().max(max).default("");
const url = z.union([z.url({ protocol: /^https?$/ }), z.literal("")]).transform((v) => v || null);
const id = z.union([z.uuid(), z.literal("")]).transform((v) => v || null);

/** "300x300, 100 KB": empty, or a size that can be read. */
const wantField = z.string().trim().max(60).default("").refine((v) => !v || readWant(v), "Write it like 300x300, 100 KB").transform((v) => readWant(v) ?? undefined);

const Input = z
  .object({
    id,
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]*$/, "Lowercase letters, numbers and dashes").max(80).default(""),
    kind: z.enum(CIRCULAR_KINDS),
    titleBn: z.string().trim().min(4, "Add the Bangla title").max(200),
    titleEn: opt(200).transform((v) => v || null),
    organization: z.string().trim().min(2, "Who published it?").max(160),
    levelId: id,
    patternId: id,
    summary: opt(8000),
    posts: z.union([z.coerce.number().int().min(1).max(1_000_000), z.literal("")]).transform((v) => (v === "" ? null : v)),
    eligibility: opt(1500),
    fee: opt(300),
    applyFrom: day,
    applyUntil: day,
    examDate: day,
    examNote: opt(200),
    applyUrl: url,
    sourceUrl: url,
    photoSize: wantField, signSize: wantField, certSize: wantField,
    morePapers: opt(800),
    fileKey: z.string().trim().max(300).transform((v) => v || null),
    status: z.enum(CIRCULAR_STATUSES),
  })
  .refine((v) => !v.applyFrom || !v.applyUntil || v.applyFrom <= v.applyUntil, { message: "The deadline is before the start", path: ["applyUntil"] })
  .refine((v) => v.status !== "published" || v.sourceUrl || v.fileKey, { message: "Add the official link or upload the circular before publishing", path: ["sourceUrl"] });

const pages = () => {
  revalidatePath("/[lang]/admin/circulars", "layout");
  revalidatePath("/[lang]/circulars", "layout");
  clearShared(SHARED.content); // the last dates beside the learning pages
  revalidatePath("/bn"); // the homepage's open-circulars section (literal paths: the route sits in a group)
  revalidatePath("/en");
};

/** Create or update a circular (editor+). */
export async function saveCircular(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await actionUser("editor");
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error.issues) };
  const { id: cid, slug: wanted, photoSize, signSize, certSize, morePapers, ...rest } = parsed.data;
  const more = morePapers.split("\n").map(safeName).filter(Boolean).slice(0, 8);
  const said: Papers = { ...(photoSize ? { photo: photoSize } : {}), ...(signSize ? { sign: signSize } : {}), ...(certSize ? { certs: certSize } : {}), ...(more.length ? { more } : {}) };
  const v = { ...rest, papers: Object.keys(said).length ? said : null };
  let slug = wanted || circularSlug(v.titleEn ?? v.organization, v.applyUntil ?? v.applyFrom ?? dhakaToday());
  for (let i = 2; i < 50; i++) {
    const [taken] = await db
      .select({ id: circulars.id })
      .from(circulars)
      .where(and(eq(circulars.slug, slug), cid ? ne(circulars.id, cid) : undefined));
    if (!taken) break;
    if (wanted) return { fieldErrors: { slug: "Another circular uses this address" } };
    slug = `${slug.replace(/-\d+$/, "")}-${i}`;
  }
  const now = new Date();
  if (cid) {
    const [old] = await db.select({ status: circulars.status, publishedAt: circulars.publishedAt }).from(circulars).where(eq(circulars.id, cid));
    if (!old) return { error: "That circular no longer exists." };
    await db
      .update(circulars)
      .set({ ...v, slug, updatedAt: now, publishedAt: v.status === "published" ? (old.publishedAt ?? now) : old.publishedAt })
      .where(eq(circulars.id, cid));
    await logActivity(user.id, "circular.update", { type: "circular", id: cid }, { status: v.status });
    pages();
    return { ok: true, id: cid };
  }
  const [row] = await db
    .insert(circulars)
    .values({ ...v, slug, createdBy: user.id, publishedAt: v.status === "published" ? now : null })
    .returning({ id: circulars.id });
  await logActivity(user.id, "circular.create", { type: "circular", id: row.id }, { status: v.status });
  pages();
  return { ok: true, id: row.id };
}

/** Delete a circular nobody has saved yet; otherwise it is archived instead (editor+). */
export async function removeCircular(cid: string): Promise<{ ok: boolean; archived?: boolean }> {
  const user = await actionUser("editor");
  if (!z.uuid().safeParse(cid).success) return { ok: false };
  const [saved] = await db.select({ id: circularFollows.userId }).from(circularFollows).where(eq(circularFollows.circularId, cid)).limit(1);
  if (saved) {
    await db.update(circulars).set({ status: "archived", updatedAt: new Date() }).where(eq(circulars.id, cid));
    await logActivity(user.id, "circular.archive", { type: "circular", id: cid });
    pages();
    return { ok: true, archived: true };
  }
  const gone = await db.delete(circulars).where(eq(circulars.id, cid)).returning({ id: circulars.id });
  if (gone.length) await logActivity(user.id, "circular.delete", { type: "circular", id: cid });
  pages();
  return { ok: gone.length > 0 };
}

/** Save / unsave a circular for reminders (any signed-in reader). */
export async function followCircular(cid: string): Promise<{ ok: boolean; following?: boolean; signIn?: boolean }> {
  let user;
  try {
    user = await actionUser();
  } catch {
    return { ok: false, signIn: true };
  }
  if (!z.uuid().safeParse(cid).success) return { ok: false };
  const following = await toggleFollow(user.id, cid);
  return following === null ? { ok: false } : { ok: true, following };
}
