import { ArrowRight, ArrowUpRight, Megaphone } from "lucide-react";

import { SectionHead } from "@/components/home/section-head";
import Link from "@/components/ui/link";
import { localHref, tr, type LinksBlock, type NoticeBlock } from "@/lib/home/blocks";
import type { Locale } from "@/lib/i18n/config";

const external = (h: string) => !h.startsWith("/");

/** Admin-added homepage blocks, drawn with the cards the homepage already uses. */
export function CustomBlock({ b, locale }: { b: NoticeBlock | LinksBlock; locale: Locale }) {
  return b.kind === "notice" ? <Notice b={b} locale={locale} /> : <Links b={b} locale={locale} />;
}

function Notice({ b, locale }: { b: NoticeBlock; locale: Locale }) {
  const title = tr(b.titleBn, b.titleEn, locale);
  const text = tr(b.textBn, b.textEn, locale);
  const label = tr(b.labelBn, b.labelEn, locale);
  const href = b.href ? localHref(b.href, locale) : "";
  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20" data-block={b.id}>
      <div className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-soft sm:flex-row sm:items-center sm:gap-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
          <Megaphone className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          {title && <h2 className="font-display text-2xl text-brand-deep">{title}</h2>}
          {text && <p className="mt-1 whitespace-pre-line text-muted-foreground">{text}</p>}
        </div>
        {href && label && (
          <a
            href={href}
            {...(external(href) ? { target: "_blank", rel: "noopener" } : {})}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary shadow-soft transition hover:shadow-hover"
          >
            {label} <ArrowRight className="size-4" />
          </a>
        )}
      </div>
    </section>
  );
}

function Links({ b, locale }: { b: LinksBlock; locale: Locale }) {
  const title = tr(b.titleBn, b.titleEn, locale);
  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20" data-block={b.id}>
      {title && <SectionHead title={title} />}
      <div className="grid gap-4 sm:grid-cols-3">
        {b.items.map((x, i) => {
          const href = localHref(x.href, locale);
          const ext = external(href);
          const cls = "group flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft transition hover:shadow-hover";
          const inner = (
            <>
              <span className="min-w-0 font-semibold">{tr(x.labelBn, x.labelEn, locale)}</span>
              <ArrowUpRight className="size-5 shrink-0 text-primary transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </>
          );
          return ext ? (
            <a key={i} href={href} target="_blank" rel="noopener" className={cls}>
              {inner}
            </a>
          ) : (
            <Link key={i} href={href} className={cls}>
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
