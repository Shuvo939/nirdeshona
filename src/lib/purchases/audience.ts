import { shelfOf } from "@/lib/courses/for-me";
import type { Audience } from "@/lib/db/schema";

export type { Audience } from "@/lib/db/schema";

const OF: Record<string, Audience> = { school: "ssc", hsc: "hsc", admission: "admission", jobs: "job" };

/** The audience a member's class belongs to ("bank-job" → job), or null when it has none. */
export const audienceOf = (level: string | null | undefined): Audience | null => (level ? (OF[shelfOf(level) ?? ""] ?? null) : null);

/** Whom a course is for, from its shelf; general and skill courses are for everyone. */
export const courseAudience = (category: string): Audience => OF[category] ?? "all";
