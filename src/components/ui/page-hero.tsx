import { ChevronRight } from "lucide-react";
import Link from "@/components/ui/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Drafting-grid backdrop used behind page headers. */
export function Blueprint() {
  return (
    <div className="blueprint" aria-hidden>
      <div className="blueprint__wash" />
      <div className="blueprint__grid" />
      <div className="orbit -right-24 -top-28 hidden size-72 opacity-70 sm:block" />
      <div className="orbit orbit--dashed -right-12 -top-16 hidden size-48 opacity-70 sm:block" />
      <div className="deco-dot animate-float right-[22%] top-[28%] hidden size-1.5 opacity-60 sm:block" />
      <div className="blueprint__fade" />
    </div>
  );
}

/** Light page header on every page: breadcrumb, eyebrow, title, intro, optional actions. */
export function PageHero({
  title,
  text,
  crumbs,
  eyebrow,
  children,
  className,
  narrow,
  compact,
  aside,
  lang,
  titleAfter,
  innerClassName,
}: {
  /** Overrides the inner width/padding, e.g. to line up with a three-column page below. */
  innerClassName?: string;
  /** Shown inline right after the title text, e.g. a verified tick. */
  titleAfter?: ReactNode;
  aside?: ReactNode;
  /** Language of the title and intro when it differs from the page's (content in the other language). */
  lang?: string;
  title: string;
  text?: string | null;
  crumbs?: Crumb[];
  eyebrow?: ReactNode;
  children?: ReactNode;
  className?: string;
  narrow?: boolean;
  /** Less space under the hero (the content right below continues it, e.g. an article). */
  compact?: boolean;
}) {
  return (
    <section className={cn("relative isolate overflow-hidden", className)}>
      <Blueprint />
      <div
        className={cn(
          "relative mx-auto px-4 pt-7 sm:pt-11",
          compact ? "pb-3 sm:pb-8" : "pb-10 sm:pb-14",
          narrow ? "max-w-3xl" : "max-w-6xl",
          innerClassName,
        )}
      >
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              {crumbs.map((c, i) => (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && (
                    <ChevronRight className="size-3.5 opacity-60" aria-hidden />
                  )}
                  {c.href ? (
                    <Link
                      href={c.href}
                      className="rounded-md hover:text-primary"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="text-foreground/80" aria-current="page">
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div
          className={cn(
            aside &&
              "grid items-center gap-6 md:grid-cols-[1fr_auto] md:gap-10",
          )}
        >
          <div className="min-w-0">
            {eyebrow && <div className="mb-3">{eyebrow}</div>}
            <h1
              lang={lang}
              className="max-w-4xl text-[1.9rem] leading-[1.3] text-brand-deep sm:text-[2.6rem]"
            >
              {title}
              {titleAfter}
            </h1>
            {text && (
              <p
                lang={lang}
                className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              >
                {text}
              </p>
            )}
            {children}
          </div>
          {aside && <div className="hidden w-52 md:block lg:w-60">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/** Small pill shown above a hero title. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="glass inline-flex items-center gap-1.5 rounded-full border border-primary/15 px-3 py-1 text-sm font-medium text-primary shadow-soft">
      {children}
    </span>
  );
}

/** Small stat chips under a hero title. */
export function HeroStats({
  items,
}: {
  items: { icon: ReactNode; label: string }[];
}) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {items.map((i) => (
        <span
          key={i.label}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1.5 text-sm text-foreground/80 shadow-soft"
        >
          <span className="text-primary">{i.icon}</span> {i.label}
        </span>
      ))}
    </div>
  );
}
