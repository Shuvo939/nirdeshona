import { isInternal, json } from "@/lib/http";
import { runAutopilot } from "@/lib/autopilot/run";
import { publishDue } from "@/lib/content/schedule";
import { renewTexts } from "@/lib/course-kit/renew";
import { pruneNextCacheNow } from "@/lib/storage/next-cache";
import { studyReminders } from "@/lib/study/remind";

// Every 10 minutes (wrangler.jsonc triggers): the database autopilot, scheduled posts going live,
// and study reminders.
// Neither touches Postgres unless there is work (see src/lib/autopilot/run.ts, lib/content/schedule.ts, lib/study/remind.ts).
// Also prunes old deploys' page cache in R2 (R2 only, a handful of list calls).
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const publish = await publishDue().catch((e: unknown) => ({ error: String(e).slice(0, 200) }));
  const reminders = await studyReminders().catch((e: unknown) => ({ error: String(e).slice(0, 200) }));
  const nextCache = await pruneNextCacheNow().catch((e: unknown) => String(e).slice(0, 200));
  if (typeof nextCache === "string" || nextCache.removed) console.log("[next-cache]", JSON.stringify(nextCache));
  // New course texts went live and nobody said so (normally the deploy does): two small R2 reads.
  const courses = await renewTexts().catch((e: unknown) => String(e).slice(0, 200));
  return json({ ...(await runAutopilot("cron")), publish, reminders, nextCache, courses });
}
