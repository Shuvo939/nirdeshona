import { z } from "zod";

import { isInternal, json } from "@/lib/http";
import { processPaperImport } from "@/lib/papers";
import { processQgenJob } from "@/lib/qgen";

// A factory batch ({ jobId }) or a past-paper import ({ importId }).
const Body = z.union([z.object({ jobId: z.uuid() }), z.object({ importId: z.uuid() })]);

// Question-factory queue consumer (cf-worker-entry.mjs): one batch per message; the batch queues the next one.
// Expected failures are recorded on the job (resume from the admin), so this answers 200 unless the database is down.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 200); // malformed message: drop it
  try {
    const b = parsed.data;
    return json({ result: "jobId" in b ? await processQgenJob(b.jobId) : await processPaperImport(b.importId) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
