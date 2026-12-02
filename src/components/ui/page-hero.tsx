import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Crumb = { label: string; href?: string };

/** Drafting-grid backdrop used behind page headers. */
export function Blueprint() {
  return (
    <div className="blueprint" aria-hidden>
      <div className="blueprint__wash" />
      <div className="blueprint__grid" />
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
}: {
  title: string;
  text?: string | null;
  crumbs?: Crumb[];
  eyebrow?: ReactNode;
  children?: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <section className={cn("relative isolate overflow-hidden", className)}>
      <Blueprint />
      <div className={cn("relative mx-auto px-4 pb-10 pt-7 sm:pb-14 sm:pt-11", narrow ? "max-w-3xl" : "max-w-6xl")}>
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="breadcrumb" className="mb-5">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              {crumbs.map((c, i) => (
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
        )}
        {eyebrow && <div className="mb-3">{eyebrow}</div>}
        <h1 className="max-w-4xl font-display text-[1.9rem] leading-[1.3] text-brand-deep sm:text-[2.6rem]">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">{text}</p>}
        {children}
      </div>
    </section>
  );
}

/** Small pill shown above a hero title. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-card/80 px-3 py-1 text-sm font-medium text-primary shadow-soft">{children}</span>;
}
