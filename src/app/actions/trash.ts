"use server";

import { and, eq, isNotNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { articles } from "@/lib/db/schema";
import { MEMBER_KINDS, purgeItem, purgeMember, purgeMyComment, restoreItem, restoreMember, restoreMyComment } from "@/lib/trash";

/*
 * Restore or erase items from a Trash. Each call takes the items the person selected (one or
 * many); there is no "empty everything" — people pick what goes.
 */

const Mine = z.array(z.object({ kind: z.enum(["article", "comment", ...MEMBER_KINDS]), id: z.uuid() })).min(1).max(200);
const Staff = z.array(z.object({ kind: z.enum(["article", "document", "quote", "disha", "dishaTest"]), id: z.uuid() })).min(1).max(200);
type Picked = { kind: string; id: string }[];

function refresh() {
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
}

/** Is this binned post the writer's own, binned by them (not by an editor)? */
async function ownBinnedPost(userId: string, id: string) {
  const [row] = await db
    .select({ id: articles.id })
    .from(articles)
    .where(and(eq(articles.id, id), eq(articles.authorId, userId), eq(articles.trashedBy, userId), isNotNull(articles.trashedAt)));
  return !!row;
}

/** Ids that worked come back, so the list drops exactly those. */
type Done = ActionState & { done?: string[] };

/* ---------------------------------------------------------------- the member's own bin */

export async function restoreMine(items: Picked): Promise<Done> {
  const user = await actionUser();
  const p = Mine.safeParse(items);
  if (!p.success) return { error: "invalid" };
  const done: string[] = [];
  for (const { kind, id } of p.data) {
    const ok =
      kind === "comment"
        ? await restoreMyComment(user.id, id)
        : kind === "article"
          ? (await ownBinnedPost(user.id, id)) && (await restoreItem("article", id))
          : await restoreMember(user.id, kind, id);
    if (ok) done.push(id);
  }
  refresh();
  return done.length ? { ok: true, done } : { error: "not_found" };
}

export async function purgeMine(items: Picked): Promise<Done> {
  const user = await actionUser();
  const p = Mine.safeParse(items);
  if (!p.success) return { error: "invalid" };
  const done: string[] = [];
  for (const { kind, id } of p.data) {
    const ok =
      kind === "comment"
        ? await purgeMyComment(user.id, id)
        : kind === "article"
          ? (await ownBinnedPost(user.id, id)) && (await purgeItem("article", id))
          : await purgeMember(user.id, kind, id);
    if (ok) done.push(id);
  }
  refresh();
  return done.length ? { ok: true, done } : { error: "not_found" };
}

/* ---------------------------------------------------------------- the staff bin */

/** Editors restore; erasing for good is for admins. */
export async function restoreStaff(items: Picked): Promise<Done> {
  const me = await actionUser("editor");
  const p = Staff.safeParse(items);
  if (!p.success) return { error: "invalid" };
  const done: string[] = [];
  for (const { kind, id } of p.data) {
    if (!(await restoreItem(kind, id))) continue;
    await logActivity(me.id, `${kind}.restore`, { type: kind, id });
    done.push(id);
  }
  refresh();
  return done.length ? { ok: true, done } : { error: "not_found" };
}

export async function purgeStaff(items: Picked): Promise<Done> {
  const me = await actionUser("admin");
  const p = Staff.safeParse(items);
  if (!p.success) return { error: "invalid" };
  const done: string[] = [];
  for (const { kind, id } of p.data) {
    if (!(await purgeItem(kind, id))) continue;
    await logActivity(me.id, `${kind}.purge`, { type: kind, id });
    done.push(id);
  }
  refresh();
  return done.length ? { ok: true, done } : { error: "not_found" };
}
