"use server";

import { partOf } from "@/components/course-kit/parts";
import { getSessionUser, sessionCheckFailed } from "@/lib/auth/session";
import { kitAsk } from "@/lib/course-kit/access";
import { kitContent } from "@/lib/course-kit/all";
import { isKitId } from "@/lib/course-kit/kit";
import { isLocale } from "@/lib/i18n/config";

/**
 * A Pro part of a course (the rest of a lesson, a practice set, a challenge …) for a learner who may open it: rendered on the
 * server and streamed to the page, so the static page never carries it. Null when they may not, "later" when that can't be known just now.
 */
export async function loadProPart(lang: string, kit: string, name: string) {
  if (typeof kit !== "string" || typeof name !== "string" || !isLocale(lang) || !isKitId(kit)) return null;
  const course = await kitContent(kit);
  const part = await partOf(course, name);
  if (!part) return null;
  const user = await getSessionUser().catch(() => null);
  if (!user) return (await sessionCheckFailed()) ? "later" : null;
  const asked = await kitAsk(course, user.id, part.ask);
  if (asked.verdict !== "open") return asked.verdict === "unknown" ? "later" : null;
  // Read before anything is sent: a file that can't be read is an error here, and the page says "try again".
  return await part.view(lang, asked);
}
