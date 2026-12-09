import { isInternal, json } from "@/lib/http";
import { runAutopilot } from "@/lib/autopilot/run";
import { publishDue } from "@/lib/content/schedule";

// Every 10 minutes (wrangler.jsonc triggers): the database autopilot, and scheduled posts going live.
// Neither touches Postgres unless there is work (see src/lib/autopilot/run.ts, lib/content/schedule.ts).
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const publish = await publishDue().catch((e: unknown) => ({ error: String(e).slice(0, 200) }));
  return json({ ...(await runAutopilot("cron")), publish });
}
