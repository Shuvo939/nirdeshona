import { z } from "zod";

import { DEFAULTS as D, MARK_TAGS, MAX_MARKS } from "./prefs";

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
  }),
  marks: z.record(z.string().regex(/^(ch|m)\d{1,2}\/[a-z0-9-]{2,60}$/), z.object({ tag: z.enum(MARK_TAGS), at: z.string().max(40) })).refine((m) => Object.keys(m).length <= MAX_MARKS),
});
