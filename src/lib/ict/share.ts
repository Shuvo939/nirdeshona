import "server-only";

import { and, eq, isNotNull, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import { ictProjects, ictShares } from "@/lib/db/schema";

import { isKind, TESTS, type PFile, type ProjectKind } from "./studio";

/* A project's read-only link. It shows the project as it is now, never who made it. */

const mine = (userId: string, project: string) => db.select({ id: ictProjects.id }).from(ictProjects).where(and(eq(ictProjects.id, project), eq(ictProjects.userId, userId)));

/** The project's open link; null: none; undefined: no such project of theirs. */
export async function shareOf(userId: string, project: string): Promise<string | null | undefined> {
  const [r] = await db
    .select({ share: ictShares.id })
    .from(ictProjects)
    .leftJoin(ictShares, and(eq(ictShares.projectId, ictProjects.id), isNull(ictShares.endedAt)))
    .where(and(eq(ictProjects.id, project), eq(ictProjects.userId, userId)));
  return r ? r.share : undefined;
}

export async function shareProject(userId: string, project: string): Promise<{ id: string } | { error: "not_found" | "blocked" }> {
  if (!(await mine(userId, project)).length) return { error: "not_found" };
  const [shut] = await db.select({ id: ictShares.id }).from(ictShares).where(and(eq(ictShares.projectId, project), isNotNull(ictShares.blockedAt))).limit(1);
  if (shut) return { error: "blocked" };
  // Two taps at once: the second finds the first one's link (one open link a project, by the index).
  await db.insert(ictShares).values({ projectId: project }).onConflictDoNothing();
  const id = await shareOf(userId, project);
  return id ? { id } : { error: "not_found" };
}

export async function endShare(userId: string, project: string): Promise<boolean> {
  if (!(await mine(userId, project)).length) return false;
  await db.update(ictShares).set({ endedAt: new Date() }).where(and(eq(ictShares.projectId, project), isNull(ictShares.endedAt)));
  return true;
}

/** Staff closed it after a report. */
export async function blockShare(id: string) {
  await db.update(ictShares).set({ endedAt: new Date(), blockedAt: new Date() }).where(eq(ictShares.id, id));
}

export type SharedCode = { id: string; title: string; kind: ProjectKind; files: PFile[]; updatedAt: Date };
/** What somebody with the link sees: no name, no account, no test cases. */
export async function sharedCode(id: string): Promise<SharedCode | null> {
  const [r] = await db
    .select({ id: ictShares.id, title: ictProjects.title, kind: ictProjects.kind, files: ictProjects.files, updatedAt: ictProjects.updatedAt })
    .from(ictShares)
    .innerJoin(ictProjects, eq(ictProjects.id, ictShares.projectId))
    .where(and(eq(ictShares.id, id), isNull(ictShares.endedAt)));
  return r && isKind(r.kind) ? { ...r, kind: r.kind, files: r.files.filter((f) => f.name !== TESTS) } : null;
}
