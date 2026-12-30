import { kitContent } from "@/lib/course-kit/all";
import { findSet, type KitViews } from "@/lib/course-kit/sets";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { SetRunner } from "./set-runner";

/** One practice set, ready to be written in. Its answers are in another file, which only the marking reads. */
async function setView(slug: string, locale: Locale) {
  const course = await kitContent("eng2");
  const f = findSet(course.sets, slug);
  if (!f) return null;
  const { item } = f;
  const { open, box } = await course.sets!.paper(slug);
  const base = href(locale, course.kit.path);
  const unit = course.units.find((u) => u.n === item.module)!;
  return <SetRunner key={slug} item={item.id} choices={item.choices} box={box ?? undefined} open={item.open} rewrite={item.rewrite} hunt={item.hunt} words={item.words} marks={item.marks} set={{ ...open, slug }} base={base} lessons={`${base}/${unit.slug}`} next={f.next} locale={locale} />;
}

/** HSC English 2nd Paper's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ENG2_VIEWS: KitViews = { set: (slug, locale) => setView(slug, locale) };
