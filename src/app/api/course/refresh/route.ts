import { renewTexts } from "@/lib/course-kit/renew";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json } from "@/lib/http";

/**
 * "New texts are live, look": asked by the deploy after it switched a course's index (scripts/courses/publish.ts). It takes nothing
 * and tells nothing; it compares what is live with what the pages were made from, so anyone may call it and a second call does nothing.
 */
export async function POST(req: Request) {
  if (await rateLimited("normal", `course-refresh:${ipOf(req)}`)) return tooMany();
  try {
    return json({ ok: true, renewed: await renewTexts() });
  } catch (err) {
    console.error("[course refresh]", err instanceof Error ? err.message : err);
    return json({ error: "unavailable" }, 503);
  }
}
