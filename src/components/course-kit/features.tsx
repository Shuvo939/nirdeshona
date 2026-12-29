import type { ComponentType } from "react";

import { Award, BadgeCheck, Bookmark, BookOpen, Bot, CalendarClock, ClipboardCheck, Code2, FileText, FlaskConical, Layers, List, ListChecks, MapPin, Megaphone, MessageCircleQuestion, NotebookPen, Progress, Search, SlidersHorizontal, Trophy } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { KitId } from "@/lib/course-kit/kit";
import { FEATURE_GROUPS, type FeatureId } from "@/lib/i18n/ict-features";
import { featuresOf } from "@/lib/i18n/kit-features";
import { cn } from "@/lib/utils";

export const FEATURE_ICON: Record<FeatureId, ComponentType<{ className?: string }>> = {
  lesson: BookOpen,
  contents: List,
  marks: Bookmark,
  search: Search,
  check: ListChecks,
  board: BadgeCheck,
  written: FileText,
  tests: ClipboardCheck,
  labs: FlaskConical,
  code: Code2,
  challenges: Trophy,
  tutor: Bot,
  qa: MessageCircleQuestion,
  notes: NotebookPen,
  news: Megaphone,
  study: Layers,
  progress: Progress,
  goal: CalendarClock,
  settings: SlidersHorizontal,
  certificate: Award,
};

/** A real screen of the course, shown as a phone's. */
export function FeatureShot({ id, alt, className, eager }: { id: FeatureId; alt: string; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/images/ict-tour/${id}.webp`} alt={alt} width={720} height={960} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("aspect-[3/4] w-full rounded-2xl border border-border bg-muted object-cover object-top", className)} />
  );
}

/** The course page's "features" tab: every feature by group, the main ones with their screen. */
export function FeatureGuide({ kit, locale }: { kit: KitId; locale: Locale }) {
  const F = featuresOf(kit, locale);
  return (
    <div className="flex flex-col gap-9">
      <header>
        <h2 className="text-2xl text-brand-deep">{F.title}</h2>
        <p className="mt-1 text-[15px] text-muted-foreground">{F.text}</p>
      </header>
      {FEATURE_GROUPS.map((g) => {
        const items = F.items.filter((f) => f.group === g);
        return (
          <section key={g}>
            <h3 className="mb-3 text-lg font-bold">{F.groups[g]}</h3>
            <div className="gap-3 sm:columns-2">
              {[...items].sort((a, b) => Number(!!b.shot) - Number(!!a.shot)).map((f) => {
                const I = FEATURE_ICON[f.id];
                return (
                  <article key={f.id} className={"mb-3 flex break-inside-avoid gap-4 rounded-3xl bg-card p-4 shadow-soft"}>
                    {f.shot && <FeatureShot id={f.id} alt={f.title} className="w-28 shrink-0 self-start sm:w-36" />}
                    <div className="min-w-0 flex-1">
                      <h4 className="flex items-center gap-2 font-bold leading-snug">
                        <I className="size-5 shrink-0" /> {f.title}
                      </h4>
                      <p className="mt-1.5 text-[15px] leading-relaxed">{f.text}</p>
                      <p className="mt-2 flex gap-1.5 text-sm leading-relaxed text-muted-foreground">
                        <MapPin className="mt-1 size-4 shrink-0" aria-label={F.where} /> <span>{f.how}</span>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
