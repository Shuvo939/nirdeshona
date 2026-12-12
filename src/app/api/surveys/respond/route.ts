import { eq } from "drizzle-orm";
import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { verifyCaptcha } from "@/lib/captcha";
import { hashIp } from "@/lib/contact";
import { db } from "@/lib/db";
import { surveys } from "@/lib/db/schema";
import { ipOf, rateLimited, tooMany } from "@/lib/edge";
import { json, sameOrigin } from "@/lib/http";
import { submitResponse, surveyResults } from "@/lib/surveys";
import { validateAnswers } from "@/lib/surveys/rules";

const Body = z.object({ surveyId: z.uuid(), answers: z.record(z.string(), z.unknown()), website: z.string().optional() });

/** One survey response. Guests solve the captcha; a signed-in account answers once per survey. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  if (await rateLimited("strict", `survey:${ipOf(req)}`)) return tooMany();
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  if (parsed.data.website) return json({ ok: true }); // a filled honeypot learns nothing
  const [s] = await db.select().from(surveys).where(eq(surveys.id, parsed.data.surveyId)).limit(1);
  if (!s || s.status === "draft") return json({ error: "not_found" }, 404);
  const checked = validateAnswers(s.questions, parsed.data.answers);
  if ("errors" in checked) return json({ error: "invalid", fieldErrors: checked.errors }, 400);
  const user = await getSessionUser();
  if (!user && !(await verifyCaptcha(req.headers.get("x-captcha-token"), req.headers.get("x-captcha-answer")))) return json({ error: "captcha" }, 400);
  const ipHash = user ? null : await hashIp(req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null);
  const result = await submitResponse(s, checked.answers, { userId: user?.id ?? null, ipHash });
  if (result === "closed") return json({ error: "closed" }, 409);
  if (result === "sign_in") return json({ error: "sign_in" }, 401);
  if (result === "rate_limited") return json({ error: "rate_limited" }, 429);
  const results = s.showResults ? await surveyResults(s).catch(() => undefined) : undefined;
  return json({ ok: true, duplicate: result === "duplicate", results });
}
