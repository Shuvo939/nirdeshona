"use server";

import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { parseSubmitted } from "@/lib/home/blocks";
import { resetHomeBlocks, saveHomeBlocks } from "@/lib/home/layout";

function refresh() {
  revalidatePath("/bn"); // the homepage in both languages (literal paths: the route sits in the (site) group)
  revalidatePath("/en");
  revalidatePath("/[lang]/admin/home", "page");
}

/** Save the homepage block list (admin). The form sends the whole list as JSON in `blocks`. */
export async function saveHomeLayout(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("admin");
  let raw: unknown;
  try {
    raw = JSON.parse(String(form.get("blocks") ?? "[]"));
  } catch {
    return { error: "The block list could not be read." };
  }
  const r = parseSubmitted(raw);
  if ("error" in r) return { error: r.error };
  await saveHomeBlocks(r.blocks, me.id);
  await logActivity(me.id, "home.layout", { type: "page", id: "home" }, {
    order: r.blocks.map((b) => (b.hidden ? `(${b.kind})` : b.kind)),
  });
  refresh();
  return { ok: true };
}

/** Back to the built-in homepage (every section, original order, no added blocks). */
export async function resetHomeLayout(): Promise<ActionState> {
  const me = await actionUser("admin");
  await resetHomeBlocks();
  await logActivity(me.id, "home.reset", { type: "page", id: "home" });
  refresh();
  return { ok: true };
}
