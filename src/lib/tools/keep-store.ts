import "server-only";

import { and, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { toolDocs } from "@/lib/db/schema";

import type { KeepSet, Work } from "./keep";

/* One row for each kind of work a member keeps (tool_docs, tool = "work"). An empty one says it was taken out. */
const TOOL = "work";
const row = (userId: string, set: KeepSet) => and(eq(toolDocs.userId, userId), eq(toolDocs.tool, TOOL), eq(toolDocs.docId, set));

/** Which kinds are kept, and since when: small, asked once a visit. */
export async function keptSets(userId: string): Promise<{ set: string; at: number; gone: boolean }[]> {
  const rows = await db.select({ set: toolDocs.docId, at: toolDocs.editedAt, gone: sql<boolean>`${toolDocs.data} is null` }).from(toolDocs).where(and(eq(toolDocs.userId, userId), eq(toolDocs.tool, TOOL)));
  return rows.map((r) => ({ ...r, at: r.at.getTime() }));
}
export async function keptWork(userId: string, set: KeepSet): Promise<{ at: number; work: Work } | null> {
  const [r] = await db.select({ at: toolDocs.editedAt, data: toolDocs.data }).from(toolDocs).where(row(userId, set));
  return r?.data ? { at: r.at.getTime(), work: r.data } : null;
}
/**
 * Keeps it if nothing newer came in between: `base` is the copy this device last saw (0: none). `start`: asked for
 * by hand just now, so a set taken out before may begin again; otherwise one that was taken out stays out.
 */
export async function keepWork(userId: string, set: KeepSet, work: Work, base: number, start: boolean): Promise<{ at: number } | "newer" | "gone"> {
  const at = new Date();
  const [saved] = await db
    .insert(toolDocs)
    .values({ userId, tool: TOOL, docId: set, data: work, editedAt: at })
    .onConflictDoUpdate({
      target: [toolDocs.userId, toolDocs.tool, toolDocs.docId],
      set: { data: work, editedAt: at },
      setWhere: start ? sql`${toolDocs.data} is null or ${toolDocs.editedAt} <= ${new Date(base).toISOString()}::timestamptz` : and(isNotNull(toolDocs.data), sql`${toolDocs.editedAt} <= ${new Date(base).toISOString()}::timestamptz`),
    })
    .returning({ at: toolDocs.editedAt });
  if (saved) return { at: saved.at.getTime() };
  const [there] = await db.select({ gone: sql<boolean>`${toolDocs.data} is null` }).from(toolDocs).where(row(userId, set));
  return there?.gone ? "gone" : "newer";
}
export async function dropWork(userId: string, set: KeepSet): Promise<void> {
  await db.update(toolDocs).set({ data: null, editedAt: new Date() }).where(row(userId, set));
}
