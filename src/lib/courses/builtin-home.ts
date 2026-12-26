/*
 * The player's home of a built-in course (its lessons live in code), else null. On its own so that
 * comments and announcements can link there without loading the course's content.
 */
export function builtinHome(builtin: string | null | undefined): string | null {
  return builtin === "ict" ? "/ict" : null;
}
