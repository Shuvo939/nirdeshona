import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { lessonKeyIn, type KitContent } from "./content";
import type { KitId } from "./kit";
import { worthOf } from "./papers";
import type { PlanItem, PlanUnit } from "./plan";
import { hallOnly, practiceRows } from "./sets";

/** A course as its plan needs it: names, minutes, marks and addresses. The same for everybody, so it is in the page. */
export type PlanCourse = {
  id: KitId;
  api: string;
  /** The course's address with its language. */
  base: string;
  /** What the paper is called beside another. */
  name: string;
  units: PlanUnit[];
  items: PlanItem[];
  words: { href: string; title: string } | null;
  models: boolean;
  /** Its paper's marks are known question by question. */
  marks: boolean;
};

/** The board's minutes for a mark, for a set without minutes of its own. */
const A_MARK = 1.8;

export function planCourse(c: KitContent, lang: Locale): PlanCourse {
  const base = href(lang, c.kit.path);
  const L = c.labels(lang);
  const worth = (n: number) => c.marks?.[n - c.kit.first] ?? 0;
  const book = c.kit.parts?.find((p) => p.page);
  const inBook = (n: number) => !!book && n >= book.from && n <= book.to;
  const mine = c.units.filter((u) => !inBook(u.n));
  const theBook = c.units.filter((u) => inBook(u.n));
  // The book is read beside the exam's questions, unit by unit, not before them.
  const order = mine.flatMap((u, i) => (i && theBook[i - 1] ? [u, theBook[i - 1]] : [u])).concat(theBook.slice(Math.max(0, mine.length - 1)));
  const lab = c.wordLab;
  return {
    id: c.kit.id,
    api: c.kit.api,
    base,
    name: L.title,
    units: order.map((u) => ({
      n: u.n,
      title: u.title,
      worth: worth(u.n),
      lessons: u.lessons.filter((l) => !l.extra).map((l) => ({ key: lessonKeyIn(c.kit, u, l), title: l.title, minutes: l.minutes, href: `${base}/${u.slug}/${l.slug}` })),
    })),
    items: (c.sets?.items ?? [])
      .filter((i) => !hallOnly(i) && practiceRows(i).length)
      .map((i) => ({ id: i.id, name: i.name, unit: i.module, worth: worthOf(c, i), minutes: i.minutes ?? Math.max(5, Math.round(worthOf(c, i) * (i.pace ?? A_MARK))), ...(i.write ? { write: true as const } : {}), sets: practiceRows(i).map((r) => [r.slug, r.key] as [string, string]) })),
    words: lab ? { href: `${base}/lab/${lab}`, title: L.labNames[lab] } : null,
    models: !!c.models?.length,
    marks: !!c.marks,
  };
}
