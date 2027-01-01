import { z } from "zod";

import { readKey } from "@/lib/course-kit/kit";

import { DEFAULTS as D, MARK_TAGS, MAX_MARKS, MAX_SETUPS } from "./prefs";

/** A saved or posted row: a missing or wrong setting falls back to its default. */
export const PrefsBody = z.object({
  settings: z.object({
    spacing: z.enum(["tight", "normal", "roomy"]).catch(D.spacing),
    paper: z.enum(["plain", "warm"]).catch(D.paper),
    motion: z.boolean().catch(D.motion),
    mode: z.enum(["full", "revision"]).catch(D.mode),
    board: z.boolean().catch(D.board),
    practice: z.boolean().catch(D.practice),
    autoNext: z.boolean().catch(D.autoNext),
    vibrate: z.boolean().catch(D.vibrate),
    examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().catch(D.examDate),
    daily: z.number().int().min(1).max(6).catch(D.daily),
    minutes: z.number().int().min(10).max(240).catch(D.minutes),
    level: z.object({ at: z.string().max(40), by: z.record(z.string().regex(/^\d{1,2}$/), z.tuple([z.number().int().min(0).max(99), z.number().int().min(0).max(99)])) }).nullable().catch(D.level),
    setups: z.array(z.object({ name: z.string().trim().min(1).max(60), own: z.string().max(600) })).max(MAX_SETUPS).catch(D.setups),
    batch: z.string().regex(/^20\d\d$/).nullable().catch(D.batch),
  }),
  marks: z.record(z.string().refine((k) => !!readKey(k)), z.object({ tag: z.enum(MARK_TAGS), at: z.string().max(40) })).refine((m) => Object.keys(m).length <= MAX_MARKS),
});
