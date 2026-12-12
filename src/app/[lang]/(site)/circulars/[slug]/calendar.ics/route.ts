import { site } from "@/config/site";
import { getCircular } from "@/lib/circulars";
import { circularIcs } from "@/lib/circulars/rules";
import { isLocale } from "@/lib/i18n/config";

/** The circular's deadline and exam as all-day calendar events (with reminders). */
export async function GET(_req: Request, ctx: RouteContext<"/[lang]/circulars/[slug]/calendar.ics">) {
  const { lang, slug } = await ctx.params;
  if (!isLocale(lang)) return new Response("Not found", { status: 404 });
  const row = await getCircular(slug).catch(() => null);
  if (!row || (!row.c.applyUntil && !row.c.examDate)) return new Response("Not found", { status: 404 });
  const { c } = row;
  const body = circularIcs({ id: c.id, title: lang === "en" && c.titleEn ? c.titleEn : c.titleBn, url: `${site.url.replace(/\/$/, "")}/${lang}/circulars/${c.slug}`, applyFrom: c.applyFrom, applyUntil: c.applyUntil, examDate: c.examDate });
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${c.slug}.ics"`,
      "cache-control": "public, max-age=300",
    },
  });
}
