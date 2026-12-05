"use server";

import { eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { mediaUsage } from "@/lib/admin/media";
import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { media } from "@/lib/db/schema";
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
