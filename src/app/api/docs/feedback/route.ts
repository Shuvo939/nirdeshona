import { z } from "zod";

import { ipOf, rateLimited } from "@/lib/edge";
import { recordDocFeedback } from "@/lib/help";
import { errorResponse, json, sameOrigin } from "@/lib/http";

const Body = z.object({ locale: z.enum(["bn", "en"]), path: z.string().regex(/^\/(?:bn|en)\/docs(?:\/[\w-]+){0,3}$/), helpful: z.boolean(), note: z.string().max(500).optional() });

// "Was this helpful?" on a documentation page; staff read it on /admin/help. Nothing about the reader is stored.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  if (await rateLimited("normal", `docfb:${ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  try {
    await recordDocFeedback(parsed.data.locale, parsed.data.path, parsed.data.helpful, parsed.data.note ?? null);
    return json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
