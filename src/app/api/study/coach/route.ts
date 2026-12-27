import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { coachAdvice } from "@/lib/coach";
import { rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";

/** AI study advice from the signed-in person's own results (lib/coach). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `coach:${user.id}`)) return tooMany();
  const p = z.object({ lang: z.enum(["bn", "en"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  try {
    const r = await coachAdvice(user.id, p.data.lang);
    return json(r, r.ok ? 200 : r.error === "quota" ? 429 : r.error === "few" ? 400 : r.error === "exam" ? 409 : 503);
  } catch (err) {
    console.error("[coach]", err instanceof Error ? err.message : err);
    return json({ ok: false, error: "unavailable" }, 503);
  }
}
