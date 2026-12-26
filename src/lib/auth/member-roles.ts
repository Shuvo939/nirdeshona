import { roleAtLeast, type Role } from "./roles";

/**
 * Member roles: what a person does on the site, any number at once (like Udemy's learner and
 * instructor in one account). The staff level (`users.role`) is separate and only opens the admin
 * console. Pure, so rules, menus and tests share it.
 *  - teacher: builds exams, questions and courses (Studio; the editors open in the console)
 *  - writer:  writes for the blog (/dashboard/studio/writing)
 */
export const MEMBER_ROLES = ["teacher", "writer"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
/** Roles staff grant by hand. */
export const GRANTABLE_ROLES = ["teacher", "writer"] as const satisfies readonly MemberRole[];

export function isMemberRole(v: unknown): v is MemberRole {
  return typeof v === "string" && (MEMBER_ROLES as readonly string[]).includes(v);
}

/** Every member role a person has: explicit grants plus what their own workflows imply. */
export function memberRolesOf(a: { granted: readonly string[] | null | undefined; role: Role; writerSince?: Date | string | null }): MemberRole[] {
  const has = new Set<MemberRole>((a.granted ?? []).filter(isMemberRole));
  // Teachers on the old single-role model, and every editor and above, can teach and write.
  if (roleAtLeast(a.role, "teacher")) has.add("teacher");
  if (a.writerSince || roleAtLeast(a.role, "editor")) has.add("writer");
  return MEMBER_ROLES.filter((r) => has.has(r));
}

/**
 * The staff level that applies: a member with the teacher role works in the console's exam tools
 * like a teacher-level account (and, like them, enters the e-mailed staff code first).
 */
export function staffLevel(role: Role, granted: readonly string[] | null | undefined): Role {
  return role === "student" && (granted ?? []).includes("teacher") ? "teacher" : role;
}

/** Does this person have any role that makes things (Studio is for them)? */
export const isCreator = (roles: readonly MemberRole[]) => roles.length > 0;
