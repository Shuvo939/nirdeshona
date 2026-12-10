import { roleAtLeast, type Role } from "@/lib/auth/roles";

/* Badges earned by rules (pure). Shown on the public profile and the points page; never stored. */

export type RuleBadge = "team" | "editor" | "teacher" | "writer" | "finisher" | "examiner" | "voice";

/** How many of each a member needs for the activity badges (admins can change these in Settings). */
export type BadgeRules = { writer: number; finisher: number; examiner: number; voice: number };
export const BADGE_RULES: BadgeRules = { writer: 1, finisher: 1, examiner: 5, voice: 10 };

export function ruleBadges(role: Role, s: { articles: number; certificates: number; exams: number; comments: number }, need: BadgeRules = BADGE_RULES): RuleBadge[] {
  const out: RuleBadge[] = [];
  if (roleAtLeast(role, "admin")) out.push("team");
  else if (role === "editor") out.push("editor");
  else if (role === "teacher") out.push("teacher");
  if (s.articles >= need.writer) out.push("writer");
  if (s.certificates >= need.finisher) out.push("finisher");
  if (s.exams >= need.examiner) out.push("examiner");
  if (s.comments >= need.voice) out.push("voice");
  return out;
}
