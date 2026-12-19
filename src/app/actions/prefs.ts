"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { actionUser } from "@/lib/auth/action";
import type { Prefs } from "@/lib/prefs/defs";
import { writePrefs } from "@/lib/prefs";

// Kept here, not in lib/prefs/defs (imported by client components on every page): zod stays out of the browser bundle.
const PrefsPatch = z.record(z.string(), z.unknown());

/** Save part of the member's own layout / display choices. Returns the complete saved prefs. */
export async function savePrefs(patch: Record<string, unknown>): Promise<{ ok: true; prefs: Prefs } | { ok: false }> {
  const user = await actionUser();
  const parsed = PrefsPatch.safeParse(patch);
  if (!parsed.success) return { ok: false };
  const prefs = await writePrefs(user.id, parsed.data);
  revalidatePath("/[lang]/me", "page");
  revalidatePath("/[lang]/dashboard", "page");
  return { ok: true, prefs };
}

/** Back to the defaults. */
export async function resetPrefs(): Promise<{ ok: true; prefs: Prefs }> {
  const user = await actionUser();
  const prefs = await writePrefs(user.id, { tabs: [], shortcuts: undefined, home: {}, dash: {}, text: "md", motion: "auto", startPage: "home", sathi: "help", chatHeads: true });
  revalidatePath("/[lang]/me", "page");
  revalidatePath("/[lang]/dashboard", "page");
  return { ok: true, prefs };
}
