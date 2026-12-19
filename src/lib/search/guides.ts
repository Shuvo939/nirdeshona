/*
 * The public documentation shaped for the help centre's matcher (lib/help/search), so the site
 * search finds guide pages the same way the help centre finds its articles. Pure; built once per
 * isolate. Team sections are left out.
 */
import { docHref, sectionOf } from "@/lib/docs";
import { DOC_PAGES } from "@/lib/docs/pages.generated";
import { plainText } from "@/lib/docs/plain-text";
import type { Locale } from "@/lib/i18n/config";

export type GuideDoc = { id: string; title: string; summary: string; body: string; keywords: string[]; path: string };
const guideMemo = new Map<Locale, GuideDoc[]>();
/** The public documentation in a language, shaped for the help matcher (built once per isolate). */
export function guidePages(locale: Locale): GuideDoc[] {
  const hit = guideMemo.get(locale);
  if (hit) return hit;
  const list = DOC_PAGES.filter((p) => p.locale === locale && !sectionOf(p.section)?.team).map((p) => ({
    id: `${p.section}/${p.slug}`,
    title: p.title,
    summary: p.description,
    body: plainText(p.body),
    keywords: p.headings.map((h) => h.text),
    path: docHref(locale, p).replace(/^\/(?:bn|en)/, ""),
  }));
  guideMemo.set(locale, list);
  return list;
}
