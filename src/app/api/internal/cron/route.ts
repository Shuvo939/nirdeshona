import { runMaintenance } from "@/lib/exam/service";
import { isInternal, json } from "@/lib/http";

// Every 3 hours (wrangler.jsonc triggers; each run wakes the Neon compute, so it stays rare): auto-submit expired attempts, re-queue stuck grading.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  return json(await runMaintenance());
}
