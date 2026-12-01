import "server-only";

import { getSessionUser, roleAtLeast, type Role, type SessionUser } from "./session";

export class ActionError extends Error {}

/** For server actions: the signed-in user with at least `min` role, or an ActionError. */
export async function actionUser(min: Role = "student"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new ActionError("unauthorized");
  if (!roleAtLeast(user.role, min)) throw new ActionError("forbidden");
  return user;
}

export type ActionState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string>; id?: string } | null;

/** zod issues → { field: message } */
export function fieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "_");
    out[k] ??= i.message;
  }
  return out;
}
