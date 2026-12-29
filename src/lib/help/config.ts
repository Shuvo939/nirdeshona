import "server-only";

import { and, desc, eq, gt, isNotNull, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { dishaConfig, dishaTestRuns, users } from "@/lib/db/schema";
import { forget, memo } from "@/lib/memo";

import { DEFAULT_BEHAVIOUR, DEFAULT_SETTINGS, readBehaviour, readSettings, type Behaviour, type DishaSettings } from "./behaviour-rules";

/*
 * Disha's behaviour and settings as versions (disha_config). Read at most once a minute per Worker isolate; if the
 * table can't be read, the defaults apply, so an outage here never silences Disha.
 */

const KEY = "disha:config";
export type LiveConfig = { behaviour: Behaviour; /** null = the built-in behaviour. */ version: number | null; settings: DishaSettings };

export const liveConfig = (): Promise<LiveConfig> =>
  memo(KEY, 60_000, async () => {
    const rows = await db.select().from(dishaConfig).where(eq(dishaConfig.status, "live"));
    const b = rows.find((r) => r.kind === "behaviour");
    return { behaviour: b ? readBehaviour(b.data) : DEFAULT_BEHAVIOUR, version: b?.version ?? null, settings: readSettings(rows.find((r) => r.kind === "settings")?.data) };
  }).catch(() => ({ behaviour: DEFAULT_BEHAVIOUR, version: null, settings: DEFAULT_SETTINGS }));

/** Read anew here, and in the list the browser reads (lib/help/shards.ts). */
async function told() {
  forget(KEY);
  await (await import("./shards")).publishLists().catch((e: unknown) => console.error("[disha] lists", e));
}

const next = (kind: "behaviour" | "settings") => sql<number>`(select coalesce(max(c.version), 0) + 1 from disha_config c where c.kind = ${kind})`;

export async function draftBehaviour() {
  const [row] = await db
    .select()
    .from(dishaConfig)
    .where(and(eq(dishaConfig.kind, "behaviour"), eq(dishaConfig.status, "draft")));
  return row ? { ...row, data: readBehaviour(row.data) } : null;
}

export async function saveDraft(data: Behaviour, note: string | null, by: string): Promise<void> {
  const set = { data, note, by, updatedAt: new Date() };
  const done = await db
    .update(dishaConfig)
    .set(set)
    .where(and(eq(dishaConfig.kind, "behaviour"), eq(dishaConfig.status, "draft")))
    .returning({ id: dishaConfig.id });
  if (!done.length) await db.insert(dishaConfig).values({ kind: "behaviour", status: "draft", version: next("behaviour"), ...set });
}

export async function dropDraft(): Promise<boolean> {
  const done = await db
    .delete(dishaConfig)
    .where(and(eq(dishaConfig.kind, "behaviour"), eq(dishaConfig.status, "draft")))
    .returning({ id: dishaConfig.id });
  return done.length > 0;
}

/** The last finished run of the saved questions against this draft as it stands now. */
export async function draftRun(since: Date) {
  const [run] = await db
    .select()
    .from(dishaTestRuns)
    .where(and(eq(dishaTestRuns.draft, true), isNotNull(dishaTestRuns.finishedAt), gt(dishaTestRuns.startedAt, since)))
    .orderBy(desc(dishaTestRuns.startedAt))
    .limit(1);
  return run ?? null;
}

/** The draft goes live. Returns its number; null when it hasn't been tested since the last change, or there is none. */
export async function publishDraft(by: string): Promise<number | null> {
  const draft = await draftBehaviour();
  if (!draft || !(await draftRun(draft.updatedAt))) return null;
  await db.transaction(async (tx) => {
    await tx
      .update(dishaConfig)
      .set({ status: "old" })
      .where(and(eq(dishaConfig.kind, "behaviour"), eq(dishaConfig.status, "live")));
    await tx.update(dishaConfig).set({ status: "live", by, publishedAt: new Date() }).where(eq(dishaConfig.id, draft.id));
  });
  await told();
  return draft.version;
}

/** An earlier version (0 = the built-in one) becomes the draft; it is tested and published like any other. */
export async function draftFrom(version: number, by: string): Promise<boolean> {
  if (version === 0) {
    await saveDraft(DEFAULT_BEHAVIOUR, "Back to the built-in behaviour", by);
    return true;
  }
  const [row] = await db
    .select()
    .from(dishaConfig)
    .where(and(eq(dishaConfig.kind, "behaviour"), eq(dishaConfig.version, version)));
  if (!row) return false;
  await saveDraft(readBehaviour(row.data), `From version ${version}`, by);
  return true;
}

/** Settings work at once; every save is kept as a version. */
export async function saveSettings(data: DishaSettings, by: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .update(dishaConfig)
      .set({ status: "old" })
      .where(and(eq(dishaConfig.kind, "settings"), eq(dishaConfig.status, "live")));
    await tx.insert(dishaConfig).values({ kind: "settings", status: "live", version: next("settings"), data, by, publishedAt: new Date() });
  });
  await told();
}

export async function configHistory(kind: "behaviour" | "settings", limit = 20) {
  return db
    .select({ id: dishaConfig.id, version: dishaConfig.version, status: dishaConfig.status, note: dishaConfig.note, at: dishaConfig.publishedAt, updatedAt: dishaConfig.updatedAt, by: users.name })
    .from(dishaConfig)
    .leftJoin(users, eq(users.id, dishaConfig.by))
    .where(and(eq(dishaConfig.kind, kind), sql`${dishaConfig.status} <> 'draft'`))
    .orderBy(desc(dishaConfig.version))
    .limit(limit);
}
