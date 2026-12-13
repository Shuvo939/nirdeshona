import { isInternal, json } from "@/lib/http";
import { runAutopilot } from "@/lib/autopilot/run";
import { publishDue } from "@/lib/content/schedule";
import { pruneNextCacheNow } from "@/lib/storage/next-cache";

// Every 10 minutes (wrangler.jsonc triggers): the database autopilot, and scheduled posts going live.
// Neither touches Postgres unless there is work (see src/lib/autopilot/run.ts, lib/content/schedule.ts).
// Also prunes old deploys' page cache in R2 (R2 only, a handful of list calls).
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const publish = await publishDue().catch((e: unknown) => ({ error: String(e).slice(0, 200) }));
  const nextCache = await pruneNextCacheNow().catch((e: unknown) => String(e).slice(0, 200));
  if (typeof nextCache === "string" || nextCache.removed) console.log("[next-cache]", JSON.stringify(nextCache));
  return json({ ...(await runAutopilot("cron")), publish, nextCache });
}
