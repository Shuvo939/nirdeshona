/*
 * The public documentation shaped for the help centre's matcher (lib/help/search), so the site
 * search finds guide pages the same way the help centre finds its articles. Built once per isolate
 * from the page info and the public bodies (lib/docs/server). Team sections are left out.
 */
import { docHref, sectionOf } from "@/lib/docs";
import { DOC_PAGES } from "@/lib/docs/pages.generated";
import { plainText } from "@/lib/docs/plain-text";
import { publicBodiesOf } from "@/lib/docs/server";
import type { Locale } from "@/lib/i18n/config";

export type GuideDoc = { id: string; title: string; summary: string; body: string; keywords: string[]; path: string };
const guideMemo = new Map<Locale, Promise<GuideDoc[]>>();

async function build(locale: Locale): Promise<GuideDoc[]> {
  const bodies = await publicBodiesOf(locale);
  return DOC_PAGES.filter((p) => p.locale === locale && !sectionOf(p.section)?.team).map((p) => ({
    id: `${p.section}/${p.slug}`,
    title: p.title,
    summary: p.description,
    body: plainText(bodies.get(`${p.section}/${p.slug}`) ?? ""),
    keywords: p.headings.map((h) => h.text),
    path: docHref(locale, p).replace(/^\/(?:bn|en)/, ""),
  }));
}

/** The public documentation in a language, shaped for the help matcher (built once per isolate). */
export function guidePages(locale: Locale): Promise<GuideDoc[]> {
  let hit = guideMemo.get(locale);
  if (!hit) {
    hit = build(locale).catch((err) => {
      guideMemo.delete(locale);
      throw err;
    });
    guideMemo.set(locale, hit);
  }
  return hit;
}
