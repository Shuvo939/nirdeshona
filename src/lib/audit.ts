import "server-only";

import { db } from "@/lib/db";
import { auditLog } from "@/lib/db/schema";
import { nudgeDisha } from "@/lib/registry/nudge";

/** Record a staff action (publish, delete, role change, grade override …). Never throws. */
export async function logActivity(actorId: string | null, action: string, target?: { type: string; id: string }, meta?: Record<string, unknown>) {
  await db
    .insert(auditLog)
    .values({ actorId, action, targetType: target?.type, targetId: target?.id, meta: meta ?? null })
    .catch((e) => console.warn("[audit]", e instanceof Error ? e.message : e));
  // Most staff actions change something people see: Disha looks a minute later (cheap when nothing did).
  nudgeDisha();
}
