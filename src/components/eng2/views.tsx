import type { KitViews } from "@/lib/course-kit/sets";
import { ENG2 } from "@/lib/eng2/kit";
import { findSet } from "@/lib/eng2/sets";
import { href } from "@/lib/utils";

import { SetRunner } from "./set-runner";

/** HSC English 2nd Paper's own Pro parts, for the kit (components/course-kit/parts.tsx). */
export const ENG2_VIEWS: KitViews = {
  set: (slug, locale) => {
    const f = findSet(slug);
    if (!f) return null;
    const { item } = f;
    const base = href(locale, ENG2.kit.path);
    return <SetRunner key={slug} item={item.id} choices={item.choices} box={f.box ?? undefined} open={item.open} rewrite={item.rewrite} hunt={item.hunt} words={item.words} set={{ ...f.open, slug }} base={base} lessons={`${base}/${ENG2.units[item.module].slug}`} next={f.next} locale={locale} />;
  },
};
