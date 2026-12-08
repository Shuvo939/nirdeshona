import { z } from "zod";

import { processTranslationJob } from "@/lib/content/translate";
import { isInternal, json } from "@/lib/http";

const Body = z.object({ jobId: z.uuid() });

// Translate queue consumer (cf-worker-entry.mjs). Failures are recorded on the job (the editor
// retries from the admin), so this answers 200 unless the database itself is unreachable.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 200); // malformed message: drop it
  try {
    return json({ result: await processTranslationJob(parsed.data.jobId) });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
