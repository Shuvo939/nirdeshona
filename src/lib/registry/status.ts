import "server-only";

import { count, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { contentChanges, contentIndex, contentSync } from "@/lib/db/schema";

import { CONNECTORS } from "./index";

/** For Admin → Disha → Knowledge → What Disha knows. */
export async function registryStatus() {
  const [known, sync, waiting] = await Promise.all([
    db.select({ kind: contentIndex.kind, n: sql<number>`count(distinct ${contentIndex.ref})::int` }).from(contentIndex).groupBy(contentIndex.kind),
    db.select().from(contentSync),
    db.select({ kind: contentChanges.kind, n: count() }).from(contentChanges).groupBy(contentChanges.kind),
  ]);
  return CONNECTORS.map((c) => {
    const s = sync.find((x) => x.kind === c.kind);
    return {
      kind: c.kind, label: c.label, who: c.who, inCode: !c.tables.length,
      known: known.find((k) => k.kind === c.kind)?.n ?? 0,
      waiting: waiting.find((k) => k.kind === c.kind)?.n ?? 0,
      total: s?.source ?? null, problem: s?.problem ?? null, matchedAt: s?.matchedAt ?? null, changedAt: s?.changedAt ?? null, fixed: s?.fixed ?? 0,
    };
  });
}
