import { OrderRunner } from "@/components/course-kit/order-runner";
import { kitContent } from "@/lib/course-kit/all";
import { findSet, type KitViews } from "@/lib/course-kit/sets";
import { ORDER_RULES } from "@/lib/eng1/order-rules";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** One practice set, ready to be worked on. Its answers are in another file, which only the marking reads. */
async function setView(slug: string, locale: Locale) {
  const course = await kitContent("eng1");
  const f = findSet(course.sets, slug);
  if (!f) return null;
  const { open } = await course.sets!.paper(slug);
  const base = href(locale, course.kit.path);
  const unit = course.units.find((u) => u.n === f.item.module)!;
  return <OrderRunner key={slug} set={{ ...open, slug }} rules={ORDER_RULES} base={base} lessons={`${base}/${unit.slug}`} next={f.next} locale={locale} />;
}

/** HSC English 1st Paper's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ENG1_VIEWS: KitViews = { set: setView };
