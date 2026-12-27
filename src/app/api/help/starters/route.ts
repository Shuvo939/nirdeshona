import { getSessionUser } from "@/lib/auth/session";
import { ipOf, rateLimited } from "@/lib/edge";
import { factsOf } from "@/lib/help/self";
import { starters } from "@/lib/help/starters";
import { json } from "@/lib/http";

/** The first questions Disha offers this reader on this page (rules only, no AI). */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const lang = url.searchParams.get("locale") === "en" ? "en" : "bn";
  const user = await getSessionUser();
  if (await rateLimited("normal", `starters:${user?.id ?? ipOf(req)}`)) return json({ error: "slow_down" }, 429);
  return json({ starters: starters(await factsOf(user?.id ?? null, lang), (url.searchParams.get("path") ?? "").slice(0, 400), lang) });
}
