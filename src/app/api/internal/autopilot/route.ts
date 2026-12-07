import { isInternal, json } from "@/lib/http";
import { runAutopilot } from "@/lib/autopilot/run";

// Every 10 minutes (wrangler.jsonc triggers): the database autopilot. Never touches Postgres
// unless the compute is already awake (see src/lib/autopilot/run.ts).
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  return json(await runAutopilot("cron"));
}
