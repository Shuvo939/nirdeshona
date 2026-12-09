import { roleAtLeast, type Role } from "@/lib/auth/roles";

/* Badges earned by rules (pure). Shown on the public profile and the points page; never stored. */

export type RuleBadge = "team" | "editor" | "teacher" | "writer" | "finisher" | "examiner" | "voice";

export function ruleBadges(role: Role, s: { articles: number; certificates: number; exams: number; comments: number }): RuleBadge[] {
  const out: RuleBadge[] = [];
  if (roleAtLeast(role, "admin")) out.push("team");
  else if (role === "editor") out.push("editor");
  else if (role === "teacher") out.push("teacher");
  if (s.articles > 0) out.push("writer");
  if (s.certificates > 0) out.push("finisher");
  if (s.exams >= 5) out.push("examiner");
  if (s.comments >= 10) out.push("voice");
  return out;
}
