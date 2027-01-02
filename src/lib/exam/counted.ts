import { eq } from "drizzle-orm";

import { examAttempts } from "@/lib/db/schema";

/**
 * Attempts whose marks count for others. Left out: those with a mark from the student's own AI (lib/exam/own-mark).
 * It goes into every query that ranks, averages over people, passes a course or reports to somebody
 * (raw SQL: `not a.own_ai`; counted.test.ts asks for it).
 */
export const counted = eq(examAttempts.ownAi, false);
