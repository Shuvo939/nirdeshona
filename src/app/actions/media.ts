"use server";

import { eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { mediaUsage, mediaWhere, type MediaUse } from "@/lib/admin/media";
import { folderOf } from "@/lib/admin/media-core";
import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { articles, media } from "@/lib/db/schema";
import { contentHash } from "@/lib/content/versions";
import { deleteObject, type BucketKind } from "@/lib/storage/r2";

const Id = z.uuid();
const refresh = () => revalidatePath("/[lang]/admin/media", "page");

export async function saveMediaAlt(id: string, alt: string): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const value = alt.trim().slice(0, 300) || null;
  await db.update(media).set({ alt: value }).where(eq(media.id, id));
  await logActivity(me.id, "media.alt", { type: "media", id });
  refresh();
  return { ok: true };
}

/** Delete the R2 object and its row. Files still in use need `force` (the page warns first). */
export async function deleteMedia(id: string, force = false): Promise<ActionState> {
  const me = await actionUser("editor");
  if (!Id.safeParse(id).success) return { error: "invalid" };
  const u = await mediaUsage(id);
  if (!u) return { error: "Not found" };
  if (u.usedIn.length && !force) return { error: `In use: ${u.usedIn.join(", ")}` };
  await deleteObject(u.bucket as BucketKind, u.key).catch((e) => console.warn("[media] delete", e instanceof Error ? e.message : e));
  await db.delete(media).where(eq(media.id, id));
  await logActivity(me.id, "media.delete", { type: "media", id }, { key: u.key, usedIn: u.usedIn });
  refresh();
  return { ok: true };
}

/** Bulk delete skips anything still in use and reports how many were removed. */
export async function bulkDeleteMedia(ids: string[]): Promise<ActionState & { deleted?: number; skipped?: number }> {
  const me = await actionUser("editor");
  const list = ids.filter((i) => Id.safeParse(i).success).slice(0, 200);
  const removed: string[] = [];
  let skipped = 0;
  for (const id of list) {
    const u = await mediaUsage(id);
    if (!u) continue;
    if (u.usedIn.length) {
      skipped++;
      continue;
    }
    await deleteObject(u.bucket as BucketKind, u.key).catch(() => {});
    removed.push(id);
  }
  if (removed.length) await db.delete(media).where(inArray(media.id, removed));
  const deleted = removed.length;
  await logActivity(me.id, "media.bulk_delete", undefined, { deleted, skipped });
  refresh();
  return { ok: true, deleted, skipped };
}

/** Where one file is used, with links to the pages that edit it (the details panel loads this on open). */
export async function whereMediaUsed(id: string): Promise<MediaUse[]> {
  await actionUser("editor");
  if (!Id.safeParse(id).success) return [];
  const [row] = await db.select({ key: media.key }).from(media).where(eq(media.id, id)).limit(1);
  return row ? mediaWhere(row.key) : [];
}

/**
 * Swap a file for a new upload (a new image, or a cropped copy of the old one) everywhere it is used.
 * Files are served with a one-year immutable cache, so the new bytes get a new key: every reference
 * is rewritten from the old key to the new one, the old row takes the new file's details (keeping its
 * id and alt text), the new upload's own row is dropped and the old object is deleted.
 */
export async function replaceMedia(oldId: string, newId: string): Promise<ActionState & { key?: string }> {
  const me = await actionUser("editor");
  if (!Id.safeParse(oldId).success || !Id.safeParse(newId).success || oldId === newId) return { error: "invalid" };
  const rows = await db.select().from(media).where(inArray(media.id, [oldId, newId]));
  const prev = rows.find((r) => r.id === oldId);
  const next = rows.find((r) => r.id === newId);
  if (!prev || !next) return { error: "Not found" };
  if (prev.bucket !== "public" || next.bucket !== "public") return { error: "Only public files can be replaced" };
  if (folderOf(prev.key) !== folderOf(next.key)) return { error: "The new file must go to the same folder" };
  if (prev.mime.startsWith("image/") !== next.mime.startsWith("image/")) return { error: "Replace an image with an image, a file with a file" };
  const from = prev.key;
  const to = next.key;

  const hashes: { id: string; before: string; after: string }[] = [];
  await db.transaction(async (tx) => {
    const has = (col: string) => sql`${sql.raw(col)} like '%' || ${from} || '%'`;
    const swap = (col: string) => sql`replace(${sql.raw(col)}, ${from}, ${to})`;
    const changed = await tx.execute<{ id: string; title: string; body: string; translation_of: string | null }>(sql`
      update articles set
        cover_key = case when cover_key = ${from} then ${to} else cover_key end,
        body = ${swap("body")}
      where cover_key = ${from} or ${has("body")}
      returning id, title, body, translation_of`);
    // Originals whose body changed: translations based on the old text move to the new hash.
    for (const a of changed) {
      if (a.translation_of) continue;
      hashes.push({ id: a.id, before: await contentHash(a.title, a.body.replaceAll(to, from)), after: await contentHash(a.title, a.body) });
    }
    await tx.execute(sql`update documents set file_key = ${to} where file_key = ${from}`);
    await tx.execute(sql`
      update courses set
        cover_key = case when cover_key = ${from} then ${to} else cover_key end,
        description = ${swap("description")}
      where cover_key = ${from} or ${has("description")}`);
    await tx.execute(sql`
      update course_lessons set
        file_key = case when file_key = ${from} then ${to} else file_key end,
        video_url = case when video_url = ${from} then ${to} else video_url end,
        body = ${swap("body")},
        resources = ${swap("resources::text")}::jsonb
      where file_key = ${from} or video_url = ${from} or ${has("body")} or ${has("resources::text")}`);
    await tx.execute(sql`update profiles set avatar_key = ${to} where avatar_key = ${from}`);
    await tx.execute(sql`update users set image = ${swap("image")} where ${has("image")}`);
    await tx.execute(sql`
      update questions set stem = ${swap("stem")}, explanation = ${swap("explanation")}
      where ${has("stem")} or ${has("coalesce(explanation, '')")}`);
    await tx.execute(sql`
      update exercises set data = ${swap("data::text")}::jsonb, explanation = ${swap("explanation")}
      where ${has("data::text")} or ${has("coalesce(explanation, '')")}`);
    await tx.execute(sql`update help_articles set body = ${swap("body")} where ${has("body")}`);
    for (const h of hashes) {
      await tx.update(articles).set({ basedOnHash: h.after }).where(sql`${articles.translationOf} = ${h.id} and ${articles.basedOnHash} = ${h.before}`);
    }
    await tx.delete(media).where(eq(media.id, next.id));
    await tx.update(media).set({ key: to, mime: next.mime, size: next.size, width: next.width, height: next.height }).where(eq(media.id, prev.id));
  });
  await deleteObject("public", from).catch((e) => console.warn("[media] replace delete", e instanceof Error ? e.message : e));
  await logActivity(me.id, "media.replace", { type: "media", id: prev.id }, { from, to, size: next.size });
  refresh();
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
  return { ok: true, key: to };
}
