import { z } from "zod";

import { runForUser } from "@/lib/ai/run";
import { getSessionUser } from "@/lib/auth/session";
import { creditsFor } from "@/lib/credits";
import { rateLimited, tooMany } from "@/lib/edge";
import { stripPersonal } from "@/lib/help/agent-core";
import { json, sameOrigin } from "@/lib/http";
import { CV_CONTRACT, CV_MAX, cvSystem, cvUser, POLISH_MAX, readCvText, type WriteJob } from "@/lib/tools/cv/ai";

const Body = z.discriminatedUnion("job", [
  z.object({ job: z.literal("polish"), lang: z.enum(["bn", "en"]), about: z.string().max(40), headline: z.string().max(200), text: z.string().trim().min(15).max(POLISH_MAX) }),
  z.object({ job: z.literal("letter"), lang: z.enum(["bn", "en"]), post: z.string().trim().min(2).max(200), company: z.string().trim().max(200), points: z.string().trim().max(1000), cv: z.string().trim().max(CV_MAX) }).refine((b) => b.cv.length + b.points.length >= 20),
  z.object({ job: z.literal("application"), lang: z.enum(["bn", "en"]), about: z.string().trim().min(3).max(300), to: z.string().trim().max(200), points: z.string().trim().min(15).max(1500) }),
]);

/** What it costs and what is left, for the line beside the button. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  const c = await creditsFor(user.id);
  return json({ left: c.left, renewsAt: c.renewsAt, cost: c.prices.cv });
}

/** Better words for the person's own CV text, or a draft of a cover letter from it. Nothing is kept here. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (!user) return json({ error: "login" }, 401);
  if (await rateLimited("strict", `cvwrite:${user.id}`)) return tooMany();
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "invalid" }, 400);
  // Phone numbers, addresses and links have no business with the AI.
  const clean = Object.fromEntries(Object.entries(p.data).map(([k, v]) => [k, k === "job" || k === "lang" ? v : stripPersonal(v)])) as WriteJob;
  const r = await runForUser({
    userId: user.id,
    action: "cv",
    contract: CV_CONTRACT,
    context: () => ({ req: clean }),
    request: () => ({ system: cvSystem(clean.job, clean.lang), user: cvUser(clean) }),
    parse: readCvText,
  });
  if (r.ok) return json({ ok: true, own: r.source === "user" || undefined, text: r.value, remaining: r.remaining });
  return json({ ok: false, error: r.error }, r.error === "quota" ? 429 : r.error === "exam" ? 409 : 503);
}
