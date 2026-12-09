import { z } from "zod";

import { DISTRICT_SLUGS } from "./places";
import { cleanSubjects, MEDIUMS } from "./rules";

/*
 * Tuition posts and applications: validation and the rules for who sees what (unit-tested).
 */

export const POST_STATUSES = ["open", "filled", "closed", "hidden"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const APP_STATUSES = ["sent", "shortlisted", "declined", "hired", "withdrawn"] as const;
export type AppStatus = (typeof APP_STATUSES)[number];

export const TUITION_MODES = ["home", "online"] as const;
export const TUTOR_GENDERS = ["any", "male", "female"] as const;
export const POST_DAYS = 30; // a post is listed for this long; the poster can renew it
export const OPEN_LIMIT = 5; // open posts per member at a time
export const APPLY_PER_DAY = 20; // applications per tutor per day
export const SALARY_MIN = 500;
export const SALARY_MAX = 200_000;

/** Bangladeshi mobile numbers: 01XXXXXXXXX, with or without +88, Bangla digits allowed. */
export function normalizePhone(raw: string): string | null {
  const ascii = raw.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[\s()-]/g, "");
  const m = ascii.match(/^(?:\+?88)?(01[3-9]\d{8})$/);
  return m ? m[1] : null;
}

const Phone = z.string().transform((s, ctx) => {
  const p = normalizePhone(s);
  if (!p) ctx.addIssue({ code: "custom", message: "phone" });
  return p ?? "";
});

export const TuitionInput = z.object({
  levelSlug: z.string().regex(/^[a-z0-9-]{1,40}$/),
  subjects: z.union([z.string(), z.array(z.string())]).transform(cleanSubjects).pipe(z.array(z.string()).min(1)),
  medium: z.enum(MEDIUMS),
  mode: z.enum(TUITION_MODES),
  district: z.enum(DISTRICT_SLUGS),
  area: z.string().trim().max(80).default(""),
  students: z.coerce.number().int().min(1).max(10).default(1),
  studentGender: z.enum(["male", "female"]).nullable().default(null),
  tutorGender: z.enum(TUTOR_GENDERS).default("any"),
  salary: z.coerce.number().int().min(SALARY_MIN).max(SALARY_MAX),
  daysPerWeek: z.coerce.number().int().min(1).max(7),
  time: z.string().trim().max(80).default(""),
  requirements: z.string().trim().max(1000).default(""),
  phone: Phone,
});
export type TuitionInputT = z.output<typeof TuitionInput>;

export const ApplyInput = z.object({
  message: z.string().trim().max(600).default(""),
  phone: Phone,
});

/** What the poster may do to an application, by its current status. */
export function canSetApplication(from: AppStatus, to: AppStatus): boolean {
  if (from === "withdrawn" || from === to) return false;
  if (to === "shortlisted") return from === "sent" || from === "declined";
  if (to === "declined") return from === "sent" || from === "shortlisted";
  if (to === "hired") return from === "shortlisted" || from === "sent";
  return false;
}

/** The poster's phone: the poster, and tutors they shortlisted or hired. Staff never need it on the page. */
export function seesPosterPhone(viewer: { id: string } | null, post: { authorId: string }, app: { status: AppStatus } | null): boolean {
  if (!viewer) return false;
  if (viewer.id === post.authorId) return true;
  return !!app && (app.status === "shortlisted" || app.status === "hired");
}

/** Is a post listed for tutors right now? */
export function isListed(p: { status: string; expiresAt: Date }, now = new Date()): boolean {
  return p.status === "open" && p.expiresAt > now;
}

/** Tutors may apply only to listed posts they didn't write, matching the requested gender. */
export function applyProblem(
  post: { status: string; expiresAt: Date; authorId: string; tutorGender: string },
  tutor: { userId: string; status: string; gender: string | null },
  now = new Date(),
): "not_open" | "own" | "not_verified" | "gender" | null {
  if (!isListed(post, now)) return "not_open";
  if (post.authorId === tutor.userId) return "own";
  if (tutor.status !== "verified") return "not_verified";
  if (post.tutorGender !== "any" && tutor.gender !== post.tutorGender) return "gender";
  return null;
}
