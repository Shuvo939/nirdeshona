import { runMaintenance } from "@/lib/exam/service";
import { isInternal, json } from "@/lib/http";

// Hourly (wrangler.jsonc triggers; every 10 min kept the Neon compute from ever scaling to zero): auto-submit expired attempts, re-queue stuck grading.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  return json(await runMaintenance());
}
