import { OrderRunner } from "@/components/course-kit/order-runner";
import { ReadRunner } from "@/components/course-kit/read-runner";
import { WriteRunner } from "@/components/course-kit/write-runner";
import { SetRunner } from "@/components/eng2/set-runner";
import { kitContent } from "@/lib/course-kit/all";
import { findSet, type KitViews } from "@/lib/course-kit/sets";
import { ORDER_RULES } from "@/lib/eng1/order-rules";
import { WRITE_LESSONS } from "@/lib/eng1/rules";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

/** One practice set, ready to be worked on. Its answers are in another file, which only the marking reads. */
async function setView(slug: string, locale: Locale) {
  const course = await kitContent("eng1");
  const f = findSet(course.sets, slug);
  if (!f) return null;
  const { item, next } = f;
  const { open, box, write, read } = await course.sets!.paper(slug);
  const base = href(locale, course.kit.path);
  const lessons = `${base}/${course.units.find((u) => u.n === item.module)!.slug}`;
  const all = { lessons, base, next, locale };
  if (write) return <WriteRunner key={slug} slug={slug} paper={write} marks={open.marks} rules={WRITE_LESSONS[item.id]} {...all} />;
  if (read) return <ReadRunner key={slug} slug={slug} paper={read} {...all} />;
  if (item.order) return <OrderRunner key={slug} set={{ ...open, slug }} rules={ORDER_RULES} {...all} />;
  return <SetRunner key={slug} item={item} rules={course.rules!(item.id)!} box={box ?? undefined} set={{ ...open, slug }} {...all} />;
}

/** HSC English 1st Paper's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ENG1_VIEWS: KitViews = { set: setView };
