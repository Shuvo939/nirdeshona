import { z } from "zod";

import { finalizeAttempts } from "@/lib/exam/service";
import { isInternal, json } from "@/lib/http";

const Body = z.object({ attemptIds: z.array(z.uuid()).min(1).max(100) });

// Submit queue consumer (cf-worker-entry.mjs): writes a batch of submitted attempts to Postgres.
// Replies with the ids that failed; the consumer retries only those.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request", failed: [] }, 200); // malformed: drop it
  try {
    const { done, failed } = await finalizeAttempts(parsed.data.attemptIds);
    return json({ done: done.length, failed });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : String(err) }, 503);
  }
}
