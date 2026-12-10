import "server-only";

import { cache } from "react";

import { db } from "@/lib/db";
import { siteSettings } from "@/lib/db/schema";

import { resolveSettings, type SettingKey, type SettingValues } from "./defs";

export { badgeRules, pointWeights, SETTINGS, SETTING_KEYS, type SettingKey, type SettingValues } from "./defs";

/*
 * Admin-editable numbers. One small table, read at most once a minute per Worker isolate
 * (and once per request), so limits cost no extra database round-trip on most requests.
 * If the table can't be read, the defaults apply: a settings outage never blocks members.
 */

const TTL = 60_000;
let memo: { at: number; values: SettingValues } | null = null;

const load = cache(async (): Promise<SettingValues> => {
  if (memo && Date.now() - memo.at < TTL) return memo.values;
  try {
    const rows = await db.select({ key: siteSettings.key, value: siteSettings.value }).from(siteSettings);
    memo = { at: Date.now(), values: resolveSettings(rows) };
  } catch {
    return memo?.values ?? resolveSettings([]);
  }
  return memo.values;
});

export const getSettings = () => load();
export async function setting(key: SettingKey): Promise<number> {
  return (await load())[key];
}

/** After an admin saves: this isolate sees the change at once, others within a minute. */
export function forgetSettings() {
  memo = null;
}
