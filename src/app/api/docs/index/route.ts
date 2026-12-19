import { getSessionUser } from "@/lib/auth/session";
import { canRead, DOC_SECTIONS } from "@/lib/docs";
import { searchIndex } from "@/lib/docs/server";
import { isLocale } from "@/lib/i18n/config";
import { json } from "@/lib/http";

/*
 * The docs search index for the palette: public sections for everyone, team sections only for
 * the roles that may read them. Bodies come from lib/docs/server — no database beyond the session.
 */
export async function GET(req: Request) {
  const lang = new URL(req.url).searchParams.get("lang");
  const locale = isLocale(lang ?? "") ? (lang as "bn" | "en") : "bn";
  const user = await getSessionUser().catch(() => null);
  const sections = DOC_SECTIONS.filter((s) => canRead(s, user?.role ?? null));
  const res = json(await searchIndex(locale, sections));
  res.headers.set("cache-control", "private, max-age=300");
  return res;
}
