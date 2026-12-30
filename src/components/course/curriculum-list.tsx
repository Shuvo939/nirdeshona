import { Check, ChevronDown, Lock } from "@/components/icons";
import { KIND_ICON } from "@/components/course/course-card";
import Link from "@/components/ui/link";
import { ScrollToCurrent } from "@/components/ui/scroll-to-current";
import { moduleName } from "@/lib/course-kit/numbers";
import type { Curriculum } from "@/lib/courses";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

/**
 * A course's modules and lessons, for the left sidebar and the phone's drawer: ticks, locks, the open
 * lesson marked. A long course opens only the module being read; the search opens the others.
 */
export function CurriculumList({ curriculum, current, here: at, done, locked, learn, locale }: { curriculum: Curriculum; current: string | null; /** On the course page: the lesson whose module starts open. */ here?: string | null; done: Set<string>; locked: Set<string>; learn: (id: string) => string; locale: Locale }) {
  const t = getDict(locale).courses;
  const start = curriculum.map((_, i) => curriculum.slice(0, i).reduce((s, x) => s + x.lessons.length, 0));
  const long = curriculum.reduce((s, m) => s + m.lessons.length, 0) > 24;
  const here = Math.max(0, curriculum.findIndex((m) => m.lessons.some((l) => l.id === (current ?? at))));
  return (
    <nav className="flex flex-col" aria-label={t.contents}>
      <ScrollToCurrent />
      {curriculum.map((m, mi) => (
        <details key={m.id} data-module open={!long || mi === here} className="group border-b border-border last:border-0">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground text-sm font-bold text-background">{formatNumber(mi + 1, locale)}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold leading-5">{moduleName(m.title)}</span>
              <span className="block text-xs leading-4 tabular-nums text-muted-foreground">
                {formatNumber(m.lessons.filter((l) => done.has(l.id)).length, locale)}/{formatNumber(m.lessons.length, locale)}
              </span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition group-open:rotate-180" />
          </summary>
          <ul className="pb-2">
            {m.lessons.map((l, i) => {
              const I = KIND_ICON[l.kind];
              const on = l.id === current;
              return (
                <li key={l.id} data-lesson={l.title}>
                  <Link href={learn(l.id)} aria-current={on ? "page" : undefined} className={cn("flex items-start gap-3 border-l-[3px] py-2 pl-5 pr-4 text-sm transition", on ? "border-foreground bg-muted" : "border-transparent hover:bg-muted/60")}>
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold", done.has(l.id) ? "border-success bg-success text-background" : "border-border text-muted-foreground")}>
                      {done.has(l.id) ? <Check className="size-3" /> : locked.has(l.id) ? <Lock className="size-2.5" aria-label={t.locked} /> : formatNumber((long ? 0 : start[mi]) + i + 1, locale)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block leading-snug", on && "font-semibold", locked.has(l.id) && !on && "text-muted-foreground")}>{l.title}</span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <I className="size-3" /> {t.kinds[l.kind]}, {formatNumber(l.minutes, locale)} {t.minutes}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      ))}
    </nav>
  );
}
