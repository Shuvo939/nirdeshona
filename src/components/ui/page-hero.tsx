import { ChevronRight } from "@/components/icons";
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

/**
 * The page header on every page: breadcrumb, eyebrow, title, intro, optional actions. A plain white band
 * over the grey canvas (LinkedIn / Facebook style) — no backdrop pattern, a bold title, a hairline under it.
 */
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
  actions,
}: {
  /** Small buttons on the title's own line, at the right (icon buttons on phones). */
  actions?: ReactNode;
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
    <section data-page-hero className={cn("relative isolate mb-2 border-b border-border bg-card max-sm:mt-2 sm:mb-4", className)}>
      <div
        className={cn(
          "relative mx-auto px-4 pt-4 sm:pt-8",
          compact ? "pb-3 sm:pb-5" : "pb-5 sm:pb-7",
          narrow ? "max-w-3xl" : "max-w-6xl",
          innerClassName,
        )}
      >
        {/* Breadcrumbs only on wider screens: on phones the header and tab bar already say where you are. */}
        {crumbs && crumbs.length > 1 && <Crumbs items={crumbs} className="page-crumbs mb-3 hidden sm:block" />}
        <div className={cn(aside && "grid items-center gap-6 md:grid-cols-[1fr_auto] md:gap-10")}>
          <div className="min-w-0">
            {eyebrow && <div className="mb-2">{eyebrow}</div>}
            <div className="flex items-start justify-between gap-3">
              <h1 lang={lang} className="min-w-0 max-w-4xl text-[1.5rem] font-bold leading-[1.3] text-foreground sm:text-[2rem]">
                {title}
                {titleAfter}
              </h1>
              {actions && <div className="flex shrink-0 items-center gap-1.5 pt-0.5">{actions}</div>}
            </div>
            {text && (
              <p lang={lang} className="mt-1.5 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-base">
                {text}
              </p>
            )}
            {children}
          </div>
          {aside && <div data-hero-art className="hidden w-44 md:block lg:w-52">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/** A round icon button for PageHero's `actions` (label shown from `sm` up). */
export function HeroAction({ href, icon, label, primary }: { href: string; icon: ReactNode; label: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition sm:px-4",
        primary ? "bg-primary text-primary-foreground hover:opacity-90" : "border border-border bg-card hover:bg-muted",
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}

/** Small pill shown above a hero title. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-medium text-foreground/80">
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
    <div className="mt-3 flex flex-wrap gap-1.5">
      {items.map((i) => (
        <span
          key={i.label}
          className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-foreground/80 sm:text-sm"
        >
          <span className="text-muted-foreground">{i.icon}</span> {i.label}
        </span>
      ))}
    </div>
  );
}

/** Breadcrumb trail, as in the page header. */
export function Crumbs({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="breadcrumb" className={className}>
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 opacity-60" aria-hidden />}
            {c.href ? (
              <Link href={c.href} className="rounded-md hover:text-primary">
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
  );
}
