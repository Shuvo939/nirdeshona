import { z } from "zod";

import { isInternal, json } from "@/lib/http";
import { processQgenJob } from "@/lib/qgen";

const Body = z.object({ jobId: z.uuid() });

// Question-factory queue consumer (cf-worker-entry.mjs): one batch per message; the batch queues the next one.
// Expected failures are recorded on the job (resume from the admin), so this answers 200 unless the database is down.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 200); // malformed message: drop it
  try {
    return json({ result: await processQgenJob(parsed.data.jobId) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
