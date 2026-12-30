import "server-only";

import { and, asc, count, desc, eq, isNotNull, lt, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { toolDocs } from "@/lib/db/schema";

import { MAX, parseDoc, type Doc } from "./cv/model";

/*
 * Documents a member chose to keep in the account, so they are on every device. Each one is chosen by itself;
 * nothing goes up on its own. Photos never do: a CV comes back on another device without its photo.
 */
const TOOL = "cv";
/** What another device needs: the document, or that it is gone. */
export type CloudDoc = { id: string; at: number; doc: Doc | null };

const mine = (userId: string) => and(eq(toolDocs.userId, userId), eq(toolDocs.tool, TOOL));

export async function cloudDocs(userId: string): Promise<CloudDoc[]> {
  const rows = await db.select({ id: toolDocs.docId, at: toolDocs.editedAt, data: toolDocs.data }).from(toolDocs).where(mine(userId)).orderBy(desc(toolDocs.editedAt)).limit(200);
  return rows.map((r) => {
    const doc = r.data ? parseDoc(r.data) : null;
    return { id: r.id, at: r.at.getTime(), doc: doc && { ...doc, id: r.id, at: r.at.getTime() } };
  });
}

/** Keeps one. An older copy never writes over a newer one, and one that was removed does not come back by itself. */
export async function putCloudDoc(userId: string, raw: unknown, again = false): Promise<"ok" | "invalid" | "full"> {
  const doc = parseDoc(raw);
  if (!doc || !/^[a-z0-9]{4,40}$/.test(doc.id)) return "invalid";
  // A device whose clock runs ahead must not win for ever.
  const at = new Date(Math.min(doc.at || Date.now(), Date.now()));
  const data = { ...doc, at: at.getTime(), person: { ...doc.person, photo: "", sign: "" } };
  const [there] = await db.select({ gone: sql<boolean>`${toolDocs.data} is null` }).from(toolDocs).where(and(mine(userId), eq(toolDocs.docId, doc.id)));
  if (!there || there.gone) {
    const [{ n }] = await db.select({ n: count() }).from(toolDocs).where(and(mine(userId), isNotNull(toolDocs.data)));
    if (n >= MAX.docs) return "full";
  }
  await db
    .insert(toolDocs)
    .values({ userId, tool: TOOL, docId: doc.id, data, editedAt: at })
    .onConflictDoUpdate({ target: [toolDocs.userId, toolDocs.tool, toolDocs.docId], set: { data, editedAt: at }, setWhere: again ? undefined : and(lt(toolDocs.editedAt, at), isNotNull(toolDocs.data)) });
  return "ok";
}

/** Takes the words out of the account at once. */
export async function dropCloudDoc(userId: string, id: string): Promise<void> {
  await db.update(toolDocs).set({ data: null, editedAt: new Date() }).where(and(mine(userId), eq(toolDocs.docId, id)));
  // Empty rows are only a word to the other devices: a hundred are plenty.
  const old = await db.select({ id: toolDocs.docId }).from(toolDocs).where(and(mine(userId), sql`${toolDocs.data} is null`)).orderBy(asc(toolDocs.editedAt)).limit(500);
  for (const r of old.slice(0, Math.max(0, old.length - 100))) await db.delete(toolDocs).where(and(mine(userId), eq(toolDocs.docId, r.id)));
}
