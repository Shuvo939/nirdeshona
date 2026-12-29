import { isInternal, json } from "@/lib/http";
import { syncAll } from "@/lib/registry";

// Queue consumer (cf-worker-entry.mjs): content changed, bring Disha's index in step. One call for a whole batch of messages.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  try {
    return json(await syncAll());
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
