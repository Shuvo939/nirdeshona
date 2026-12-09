import { z } from "zod";

import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { listMyAttempts } from "@/lib/exam/view";
import { searchHelp } from "@/lib/help";
import { intentOf } from "@/lib/help/search";
import { errorResponse, json, sameOrigin } from "@/lib/http";
import { isLocale } from "@/lib/i18n/config";

const Body = z.object({ q: z.string().trim().min(1).max(300), locale: z.string() });

/*
 * The help assistant (no LLM): finds help articles for a message, recognises a few intents, and
 * reads the asker's own results only for themselves (the session decides whose). Nothing is sent
 * to an outside service.
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const user = await getSessionUser();
  if (await rateLimited("normal", `helpask:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isLocale(parsed.data.locale)) return json({ error: "invalid" }, 400);
  const { q, locale } = parsed.data;
  try {
    const intent = intentOf(q);
    let results: { title: string; pct: number | null; href: string }[] | null = null;
    if (intent === "my_results" && user) {
      const now = Date.now();
      results = (await listMyAttempts(user.id))
        .filter((a) => a.attempt.status === "graded" && (!a.resultPublishAt || a.resultPublishAt.getTime() <= now))
        .slice(0, 3)
        .map((a) => ({
          title: a.title,
          pct: a.attempt.maxScore > 0 ? Math.round((a.attempt.totalScore / a.attempt.maxScore) * 100) : null,
          href: `/exams/attempt/${a.attempt.id}`,
        }));
    }
    const hits = intent === "greeting" ? [] : await searchHelp(locale, q, "assistant", 3);
    return json({
      intent,
      signedIn: !!user,
      results,
      hits: hits.map((h) => ({ slug: h.slug, title: h.title, summary: h.summary })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
