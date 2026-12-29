"use server";

import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit";
import { actionUser, type ActionState } from "@/lib/auth/action";
import { KIT_LIST } from "@/lib/course-kit/kit";
import { NOT_TOLD, tellPages } from "@/lib/course-kit/renew";
import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";
import { forgetSettings, getSettings, SETTING_KEYS, SETTINGS } from "@/lib/settings";
import { clampSetting, type SettingKey } from "@/lib/settings/defs";

/** Save the admin-editable limits and point weights. Fields are `s:<key>`; only changed values are written. */
export async function saveSettings(_p: ActionState, form: FormData): Promise<ActionState> {
  const me = await actionUser("super_admin");
  const current = await getSettings();
  const fieldErrors: Record<string, string> = {};
  const changed: { key: SettingKey; from: number; to: number }[] = [];
  for (const key of SETTING_KEYS) {
    const raw = form.get(`s:${key}`);
    if (raw === null) continue;
    const text = String(raw).trim();
    const d = SETTINGS[key];
    if (!/^\d+$/.test(text) || Number(text) < d.min || Number(text) > d.max) {
      fieldErrors[d.label] = `a whole number from ${d.min} to ${d.max}`;
      continue;
    }
    const to = clampSetting(key, Number(text));
    if (to !== current[key]) changed.push({ key, from: current[key], to });
  }
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  if (changed.length === 0) return { ok: true };

  await db
    .insert(siteSettings)
    .values(changed.map((c) => ({ key: c.key, value: c.to, updatedBy: me.id })))
    .onConflictDoUpdate({ target: siteSettings.key, set: { value: sql`excluded.value`, updatedBy: me.id, updatedAt: new Date() } });
  forgetSettings();
  await logActivity(me.id, "settings.update", { type: "settings", id: "site" }, { changes: Object.fromEntries(changed.map((c) => [c.key, [c.from, c.to]])) });
  revalidatePath("/[lang]/admin/settings", "page");
  // The course players read this one from their own file (lib/course-kit/facts).
  if (changed.some((c) => c.key === "courses.popup")) for (const k of KIT_LIST) if (!(await tellPages(k.id, "none"))) return { error: NOT_TOLD };
  return { ok: true };
}
