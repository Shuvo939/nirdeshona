import { getSessionUser } from "@/lib/auth/session";
import { creditPriceList } from "@/lib/credits";
import { ipOf, rateLimited } from "@/lib/edge";
import { closedFor, greetingFor, noticeFor, withOwn } from "@/lib/help/behaviour-rules";
import { liveConfig } from "@/lib/help/config";
import { factsOf } from "@/lib/help/self";
import { pageKind, starters } from "@/lib/help/starters";
import { json } from "@/lib/http";

/** What an empty chat with Disha shows this reader on this page: the greeting, the first questions, an announcement, or why it is closed (rules only, no AI). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang = url.searchParams.get("locale") === "en" ? "en" : "bn";
  const user = await getSessionUser();
  if (await rateLimited("normal", `starters:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  const path = (url.searchParams.get("path") ?? "").slice(0, 400);
  const page = pageKind(path);
  const { behaviour, settings } = await liveConfig();
  const closed = closedFor(settings, page, !!user, lang);
  if (closed) return json({ starters: [], closed });
  const [facts, prices] = await Promise.all([factsOf(user?.id ?? null, lang), user ? creditPriceList().catch(() => null) : null]);
  return json({
    starters: withOwn(behaviour, page, lang, starters(facts, path, lang)),
    weak: facts.weakest ?? [],
    cost: prices?.tutor,
    // Inside the course Disha speaks as the course's teacher.
    hello: page === "lesson" || page === "course" ? null : greetingFor(behaviour, lang, user?.name.split(" ")[0] ?? null),
    notice: noticeFor(settings, lang),
  });
}
