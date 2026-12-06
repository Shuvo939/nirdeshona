import { z } from "zod";

import { sendEmail } from "@/lib/email";
import { isInternal, json } from "@/lib/http";

const Body = z.object({
  to: z.email(),
  subject: z.string().min(1),
  heading: z.string(),
  body: z.string(),
  cta: z.object({ label: z.string(), url: z.url() }).optional(),
  code: z.string().optional(),
  footnote: z.string().optional(),
  template: z.string().optional(),
  priority: z.enum(["critical", "high", "normal", "low"]).optional(),
  idempotencyKey: z.string().min(8),
});

// Email queue consumer.
export async function POST(req: Request) {
  if (!isInternal(req)) return json({ error: "forbidden" }, 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "bad_request" }, 200);
  const result = await sendEmail(parsed.data);
  // Skipped by the plan budget: done (a retry would only be skipped again).
  return json(result, result.ok || result.skipped ? 200 : 503);
}
