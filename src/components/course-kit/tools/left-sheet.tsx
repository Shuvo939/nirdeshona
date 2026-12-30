"use client";

import { ChevronRight, CircleCheck } from "@/components/icons";
import { GroupTitle } from "@/components/course-kit/app-list";
import { leftSummary, partHash, useLeft } from "@/components/course-kit/left";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { CHECK_SLUG } from "@/lib/ict/chapter-check";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { useUnits } from "../unit-order";
import { useKit } from "../kit-context";

/** Everything the learner skipped, by chapter: lessons jumped over, parts of finished lessons and chapter checks, each a link to the exact place. */
export default function LeftSheet({ locale, T, close, onClose }: { locale: Locale; T: IctLabels["left"]; close: string; onClose: () => void }) {
  const kit = useKit();
  const { groups, count } = useLeft();
  const units = useUnits();
  const base = `/${locale}${kit.path}`;
  const chip = "inline-flex h-9 items-center gap-0.5 rounded-full bg-muted pl-3.5 pr-2 text-[13px] font-semibold transition hover:bg-muted/70 active:scale-95";
  return (
    <Overlay open onClose={onClose} side="full" title={T.title} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      {count.all === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-success-soft text-success"><CircleCheck className="size-8" /></span>
          <p className="max-w-xs leading-relaxed text-muted-foreground">{T.none}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 pb-8 pt-4">
          <p className="px-1 text-[15px] leading-relaxed text-muted-foreground">{leftSummary(count, T, locale)}। {T.hint}</p>
          {groups.map((g) => (
            <section key={g.n}>
              <GroupTitle>{formatNumber(units.no(g.n), locale)}. {g.title}</GroupTitle>
              <ul className="divide-y divide-border rounded-2xl bg-card shadow-soft">
                {g.items.map((i) => (
                  <li key={i.key} className="px-4 py-3">
                    <p className="font-semibold leading-snug">{i.title}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {i.jumped ? (
                        <Link href={`${base}/${g.slug}/${i.slug}`} onClick={onClose} className={`${chip} bg-warning-soft`}>{T.read} <ChevronRight className="size-4" /></Link>
                      ) : (
                        i.parts.map((p) => (
                          <Link key={p} href={`${base}/${g.slug}/${i.slug}${partHash(p)}`} onClick={onClose} className={chip}>{T.parts[p]} <ChevronRight className="size-4 text-muted-foreground" /></Link>
                        ))
                      )}
                    </div>
                  </li>
                ))}
                {g.check && (
                  <li className="px-4 py-3">
                    <p className="font-semibold leading-snug">{T.chapterCheck}</p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">{T.chapterCheckText}</p>
                    <Link href={`${base}/${g.slug}/${CHECK_SLUG}`} onClick={onClose} className="mt-2 inline-flex h-9 items-center rounded-full bg-go px-4 text-[13px] font-semibold text-white">{T.startCheck}</Link>
                  </li>
                )}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Overlay>
  );
}
