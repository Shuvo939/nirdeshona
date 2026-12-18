import { roleAtLeast, type Role } from "./roles";

/**
 * Pure: may this person change a row created by `createdBy`? Platform staff (teacher level and up)
 * may change anything, as before; an instructor (teacher through a granted member role) only their own.
 */
export function ownsOrEditor(user: { id: string; role: Role; instructorOnly?: boolean }, createdBy: string | null | undefined): boolean {
  if (!user.instructorOnly && roleAtLeast(user.role, "teacher")) return true;
  return !!createdBy && createdBy === user.id;
}
