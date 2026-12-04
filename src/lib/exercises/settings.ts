import { z } from "zod";

import { DEFAULT_SETTINGS, FEEDBACK, type Settings } from "./model";

const bool = (d: boolean) => z.boolean().catch(d);

/** Validates stored or submitted settings; anything missing or invalid falls back to the default. */
export const SettingsSchema = z.object({
  mode: z.enum(["practice", "assessed"]).catch(DEFAULT_SETTINGS.mode),
  feedback: z.enum(FEEDBACK).catch(DEFAULT_SETTINGS.feedback),
  retry: bool(DEFAULT_SETTINGS.retry),
  showSolution: bool(DEFAULT_SETTINGS.showSolution),
  shuffle: bool(DEFAULT_SETTINGS.shuffle),
  attempts: z.coerce.number().int().min(0).max(100).catch(0),
  passPercent: z.coerce.number().int().min(0).max(100).catch(DEFAULT_SETTINGS.passPercent),
  caseSensitive: bool(false),
  typoTolerance: bool(false),
  checkAtEnd: bool(false),
});

export function readSettings(v: unknown): Settings {
  return SettingsSchema.parse({ ...DEFAULT_SETTINGS, ...(v && typeof v === "object" ? v : {}) });
}
