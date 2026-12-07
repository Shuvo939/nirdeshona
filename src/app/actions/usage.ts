"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { CU_STEPS, SUSPEND_STEPS, updateNeonCompute } from "@/lib/admin/usage";
import { applyPending, getAutopilot, holdAutopilot, runAutopilot, saveAutopilotSettings } from "@/lib/autopilot/run";
import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";

/*
 * Owner controls on /admin/usage (super admin only). Each call is logged. Nothing here deletes data.
 */

const Compute = z
  .object({
    endpointId: z.string().regex(/^ep-[a-z0-9-]{1,60}$/),
    minCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
    maxCu: z.number().refine((v) => (CU_STEPS as readonly number[]).includes(v)),
    suspendSeconds: z.number().refine((v) => (SUSPEND_STEPS as readonly number[]).includes(v)),
  })
  .refine((d) => d.minCu <= d.maxCu, { message: "The minimum can't be above the maximum." });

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
  await logActivity(me.id, "site.revalidate_all");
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
