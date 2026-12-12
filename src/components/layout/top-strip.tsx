import { SiteStrip } from "@/components/layout/site-strip";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { siteStrip } from "@/lib/notices";

/** Loads the special day and banner notice for the strip above the header (cached per isolate for a minute). */
export async function TopStrip({ locale }: { locale: Locale }) {
  const strip = await siteStrip();
  if (!strip.banner && !strip.days.length) return null;
  const N = getDict(locale).notices;
  return <SiteStrip strip={strip} locale={locale} labels={{ details: N.details, close: N.close, urgent: N.kind.urgent }} />;
}
