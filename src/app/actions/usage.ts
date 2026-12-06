"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { CU_STEPS, SUSPEND_STEPS, updateNeonCompute } from "@/lib/admin/usage";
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
