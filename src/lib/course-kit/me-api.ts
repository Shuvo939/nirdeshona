import "server-only";

import { getSessionUser, sessionCheckFailed } from "@/lib/auth/session";
import { json } from "@/lib/http";

import { kitCourse, publicCourse } from "./access";
import type { KitContent } from "./content";
import { learnerState } from "./learner";

/** The course's access settings (for everyone: which lessons and tools are Pro) and, when signed in, the learner's state. The course's pages themselves are the same for everyone. */
export async function sendMe(k: KitContent): Promise<Response> {
  const [user, course] = await Promise.all([getSessionUser(), kitCourse(k).catch(() => null)]);
  // Without the course's facts nothing can be said about what is open: the page keeps what it has.
  if (!course) return json({ error: "unavailable" }, 503);
  // A broken check is not "signed out": the page keeps what it has instead of asking a member to log in.
  if (!user && (await sessionCheckFailed())) return json({ error: "unavailable" }, 503);
  const pub = publicCourse(course);
  // Bought or not isn't known: not "free".
  const state = user ? await learnerState(k, course, user).catch((err: unknown) => (console.error(`[course ${k.kit.id}] me:`, err instanceof Error ? err.message : err), null)) : { user: null };
  if (!state) return json({ error: "unavailable" }, 503);
  const res = json({ ...state, course: pub });
  res.headers.set("cache-control", "private, no-store");
  return res;
}
