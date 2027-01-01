import { SiteStrip } from "@/components/layout/site-strip";
import { progress, PROGRESS_UPDATED } from "@/content/progress";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { siteStrip } from "@/lib/notices";

/** Loads the special day, the banner notice and "the site is being built" for the strip above the header (cached per isolate for a minute). */
export async function TopStrip({ locale }: { locale: Locale }) {
  const strip = await siteStrip();
  if (!strip.banner && !strip.days.length && !strip.building) return null;
  const N = getDict(locale).notices;
  const B = progress[locale];
  return <SiteStrip strip={strip} locale={locale} building={strip.building ? { key: `b:${PROGRESS_UPDATED}`, text: B.strip, more: B.stripMore } : null} labels={{ details: N.details, close: N.close, urgent: N.kind.urgent }} />;
}
