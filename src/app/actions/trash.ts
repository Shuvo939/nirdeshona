"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { adminTrash, myTrash, purgeItem, purgeMyComment, restoreItem, restoreMyComment } from "@/lib/trash";

const Id = z.uuid();
const Mine = z.enum(["article", "comment"]);
const Staff = z.enum(["article", "document", "quote"]);

function refresh() {
  revalidatePath("/[lang]", "layout");
}

/** Is this binned post the writer's own, binned by them (not by an editor)? */
async function ownBinnedPost(userId: string, id: string) {
  const [row] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.id, id), eq(articles.authorId, userId), eq(articles.trashedBy, userId), isNotNull(articles.trashedAt)));
  return !!row;
}

/* ---------------------------------------------------------------- the writer's own bin */

export async function restoreMine(kind: string, id: string): Promise<ActionState> {
  const user = await actionUser();
  const k = Mine.safeParse(kind);
  if (!k.success || !Id.safeParse(id).success) return { error: "invalid" };
  const ok = k.data === "comment" ? await restoreMyComment(user.id, id) : (await ownBinnedPost(user.id, id)) && (await restoreItem("article", id));
  if (!ok) return { error: "not_found" };
  refresh();
  return { ok: true };
}

export async function purgeMine(kind: string, id: string): Promise<ActionState> {
  const user = await actionUser();
  const k = Mine.safeParse(kind);
  if (!k.success || !Id.safeParse(id).success) return { error: "invalid" };
  const ok = k.data === "comment" ? await purgeMyComment(user.id, id) : (await ownBinnedPost(user.id, id)) && (await purgeItem("article", id));
  if (!ok) return { error: "not_found" };
  refresh();
  return { ok: true };
}

export async function emptyMyTrash(): Promise<ActionState> {
  const user = await actionUser();
  for (const r of await myTrash(user.id)) {
    if (r.kind === "comment") await purgeMyComment(user.id, r.id);
    else if (r.kind === "article") await purgeItem("article", r.id);
  }
  refresh();
  return { ok: true };
}

/* ---------------------------------------------------------------- the staff bin */

/** Editors restore; erasing for good is for admins. */
export async function restoreStaff(kind: string, id: string): Promise<ActionState> {
  const me = await actionUser("editor");
  const k = Staff.safeParse(kind);
  if (!k.success || !Id.safeParse(id).success) return { error: "invalid" };
  if (!(await restoreItem(k.data, id))) return { error: "not_found" };
  await logActivity(me.id, `${k.data}.restore`, { type: k.data, id });
  refresh();
  return { ok: true };
}

export async function purgeStaff(kind: string, id: string): Promise<ActionState> {
  const me = await actionUser("admin");
  const k = Staff.safeParse(kind);
  if (!k.success || !Id.safeParse(id).success) return { error: "invalid" };
  if (!(await purgeItem(k.data, id))) return { error: "not_found" };
  await logActivity(me.id, `${k.data}.purge`, { type: k.data, id });
  refresh();
  return { ok: true };
}

export async function emptyStaffTrash(): Promise<ActionState> {
  const me = await actionUser("admin");
  const rows = await adminTrash();
  for (const r of rows) if (r.kind !== "comment") await purgeItem(r.kind, r.id);
  await logActivity(me.id, "trash.empty", { type: "trash", id: me.id }, { count: rows.length });
  refresh();
  return { ok: true };
}
