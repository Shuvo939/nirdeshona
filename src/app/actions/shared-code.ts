"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { blockShare } from "@/lib/ict/share";

/** Close a reported piece of shared code; its owner can't share that project again. */
export async function closeSharedCode(id: string): Promise<{ ok?: true; error?: string }> {
  const me = await actionUser("editor");
  if (!z.string().uuid().safeParse(id).success) return { error: "invalid" };
  await blockShare(id);
  await logActivity(me.id, "code.close", { type: "code", id }, { via: "reports" });
  revalidatePath("/[lang]/admin/reports", "page");
  return { ok: true };
}
