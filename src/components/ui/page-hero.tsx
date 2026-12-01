import Link from "next/link";
import type { ReactNode } from "react";

export type Crumb = { label: string; href?: string };

export function PageHero({ title, text, crumbs, children }: { title: string; text?: string | null; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <section className="hero-pattern text-white">
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-8 sm:pb-14 sm:pt-12">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-white/70">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>›</span>}
                {c.href ? (
                  <Link href={c.href} className="hover:text-white">
                    {c.label}
                  </Link>
                ) : (
                  <span className="text-white/90">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
        {text && <p className="mt-3 max-w-2xl text-base text-white/80 sm:text-lg">{text}</p>}
        {children}
      </div>
    </section>
  );
}
