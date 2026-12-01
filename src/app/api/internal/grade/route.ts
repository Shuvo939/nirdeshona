import { z } from "zod";

import { processGradingJob } from "@/lib/exam/service";
import { isInternal, json } from "@/lib/http";

const Body = z.object({ answerId: z.uuid() });

// Grading queue consumer (cf-worker-entry.mjs). A non-2xx reply makes the queue retry.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 200); // malformed message: drop it
  try {
    return json({ result: await processGradingJob(parsed.data.answerId) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
