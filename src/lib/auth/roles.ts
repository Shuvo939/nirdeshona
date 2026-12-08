/** Roles, lowest to highest. Pure (no server imports) so rules and tests can use it. */
export const ROLES = ["student", "teacher", "editor", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export function roleAtLeast(role: Role, min: Role): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(min);
}
