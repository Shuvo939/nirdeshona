"use server";

import { revalidatePath } from "next/cache";
import { clearShared, SHARED } from "@/lib/shared-cache";
import { z } from "zod";

import { CU_STEPS, isValidSuspend, updateNeonCompute } from "@/lib/admin/usage";
import { endKeepAwake, KEEP_AWAKE_MAX_MINUTES, startKeepAwake } from "@/lib/ops/keep-awake";
import { applyPending, getAutopilot, holdAutopilot, runAutopilot, saveAutopilotSettings } from "@/lib/autopilot/run";
import { logActivity } from "@/lib/audit";
import { restoreAttempt, runArchive, setArchiveEnabled, setArchiveRetention } from "@/lib/exam/archive";
import { RETENTION_MAX_DAYS, RETENTION_MIN_DAYS } from "@/lib/exam/archive-core";
import { actionUser, type ActionState } from "@/lib/auth/action";

/*
 * Owner controls on /admin/usage (super admin only). Each call is logged. Only the attempt archive removes rows,
 * and only after their R2 copy is written and verified.
 */

const Compute = z
  .object({
    endpointId: z.string().regex(/^ep-[a-z0-9-]{1,60}$/),
    minCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
    maxCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
    suspendSeconds: z.number().refine(isValidSuspend, { message: "Sleep after: Neon's default, or 1 minute to 7 days." }),
  })
  .refine((d) => d.minCu <= d.maxCu, { message: "The minimum can't be above the maximum." })
  .refine((d) => d.maxCu - d.minCu <= 8, { message: "Neon allows a range of at most 8 CU: raise the minimum for a maximum above 8." });

/** Database compute size range and sleep delay. */
export async function setDatabaseCompute(input: z.input<typeof Compute>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = Compute.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "invalid" };
  const d = parsed.data;
  const res = await updateNeonCompute(d.endpointId, d);
  if ("error" in res) return { error: res.error };
  await logActivity(me.id, "neon.compute", { type: "neon_endpoint", id: d.endpointId }, { minCu: d.minCu, maxCu: d.maxCu, suspendSeconds: d.suspendSeconds });
  // A size chosen by hand wins: the autopilot waits two hours before touching it again.
  const ap = await getAutopilot().catch(() => null);
  if (ap && ap.settings.mode !== "off") await holdAutopilot(2).catch(() => {});
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/** Re-render every public page on its next visit (after a design or bulk content change). */
export async function refreshPublicPages(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  revalidatePath("/[lang]", "layout");
  clearShared(SHARED.content);
  await logActivity(me.id, "site.revalidate_all");
  return { ok: true };
}

const KeepAwake = z.object({
  endpointId: z.string().regex(/^ep-[a-z0-9-]{1,60}$/),
  minCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
  maxCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
  suspendSeconds: z.number().refine(isValidSuspend),
  minutes: z.number().int().min(5).max(KEEP_AWAKE_MAX_MINUTES),
});

/** Keep the database awake for a set time (a planned event): it won't sleep until then. */
export async function keepDatabaseAwake(input: z.input<typeof KeepAwake>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = KeepAwake.safeParse(input);
  if (!parsed.success) return { error: `Pick 5 minutes to ${KEEP_AWAKE_MAX_MINUTES / 1440} days.` };
  const { minutes, ...c } = parsed.data;
  const res = await startKeepAwake(c, minutes);
  if ("error" in res) return { error: res.error };
  await logActivity(me.id, "database.keep_awake", { type: "database", id: c.endpointId }, { minutes, until: res.until });
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/** End "keep awake" now: the previous sleep delay comes back. */
export async function stopKeepAwake(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const res = await endKeepAwake();
  if ("error" in res) return { error: res.error };
  await logActivity(me.id, "database.keep_awake_end", { type: "database", id: "compute" });
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/* ------------------------------------------------------------------ database autopilot */

const Cu = z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v));
const AutopilotInput = z.object({
  mode: z.enum(["off", "suggest", "auto"]),
  floorCu: Cu,
  baseMaxCu: Cu,
  ceilingCu: Cu,
  examMinCu: Cu,
  budgetUsd: z.number().int().min(1).max(10_000).nullable(),
  examProtection: z.boolean(),
  useAi: z.boolean(),
  quietHours: z.boolean(),
});

export async function saveAutopilot(input: z.input<typeof AutopilotInput>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = AutopilotInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "invalid" };
  const d = parsed.data;
  if (!(d.floorCu <= d.baseMaxCu && d.baseMaxCu <= d.ceilingCu)) return { error: "Keep floor ≤ everyday maximum ≤ ceiling." };
  if (d.examMinCu > d.ceilingCu) return { error: "The live-exam minimum can't be above the ceiling." };
  await saveAutopilotSettings(d);
  await logActivity(me.id, "autopilot.settings", { type: "autopilot", id: "database" }, d);
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/** Run the autopilot now (same as the 10-minute cron). */
export async function runAutopilotNow(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const res = await runAutopilot("manual");
  await logActivity(me.id, "autopilot.run", { type: "autopilot", id: "database" }, { summary: res.summary });
  revalidatePath("/[lang]/admin/usage", "page");
  return res.ok ? { ok: true, error: undefined } : { error: res.summary };
}

/** Suggest mode: accept what the autopilot proposes. */
export async function acceptAutopilot(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const res = await applyPending();
  if ("error" in res) return { error: res.error };
  await logActivity(me.id, "autopilot.apply", { type: "autopilot", id: "database" }, res.size);
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/* ------------------------------------------------------------------ attempt archive (lib/exam/archive.ts) */

/** Turn the automatic archive of old attempt details on or off. */
export async function setAttemptArchive(enabled: boolean): Promise<ActionState> {
  const me = await actionUser("super_admin");
  await setArchiveEnabled(enabled === true);
  await logActivity(me.id, enabled ? "archive.enable" : "archive.disable", { type: "archive", id: "attempts" });
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

const Retention = z.object({
  practiceDays: z.number().int().min(RETENTION_MIN_DAYS).max(RETENTION_MAX_DAYS),
  liveDays: z.number().int().min(RETENTION_MIN_DAYS).max(RETENTION_MAX_DAYS),
});

/** How many days practice and live attempt details stay in the database before the archive moves them to R2. */
export async function setAttemptRetention(input: z.input<typeof Retention>): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const parsed = Retention.safeParse(input);
  if (!parsed.success) return { error: `Use whole days from ${RETENTION_MIN_DAYS} to ${RETENTION_MAX_DAYS}.` };
  const saved = await setArchiveRetention(parsed.data);
  await logActivity(me.id, "archive.retention", { type: "archive", id: "attempts" }, { practiceDays: saved.practiceDays, liveDays: saved.liveDays });
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}

/** One archive pass now (the 3-hourly cron does the same while it's on). */
export async function runAttemptArchiveNow(): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const run = await runArchive({ force: true });
  await logActivity(me.id, "archive.run", { type: "archive", id: "attempts" }, run);
  revalidatePath("/[lang]/admin/usage", "page");
  return "off" in run ? { ok: true } : run.failed ? { error: `${run.archived} archived, ${run.failed} failed: ${run.errors[0] ?? ""}` } : { ok: true };
}

/** Bring an archived attempt's answers back into the database (complaint, review, re-mark). */
export async function restoreArchivedAttempt(attemptId: string): Promise<ActionState> {
  const me = await actionUser("super_admin");
  if (!z.uuid().safeParse(attemptId).success) return { error: "That isn't an attempt id." };
  const res = await restoreAttempt(attemptId).catch((e) => ({ ok: false as const, error: String(e instanceof Error ? e.message : e) }));
  if (!res.ok) return { error: res.error === "not_found" ? "No attempt with that id." : res.error === "not_archived" ? "That attempt isn't archived." : res.error };
  await logActivity(me.id, "archive.restore", { type: "exam_attempt", id: attemptId }, { answers: res.answers });
  revalidatePath("/[lang]/admin/usage", "page");
  return { ok: true };
}
