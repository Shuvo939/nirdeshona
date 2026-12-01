import { runMaintenance } from "@/lib/exam/service";
import { isInternal, json } from "@/lib/http";

// Every 10 minutes (wrangler.jsonc triggers): auto-submit expired attempts, re-queue stuck grading.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  return json(await runMaintenance());
}
