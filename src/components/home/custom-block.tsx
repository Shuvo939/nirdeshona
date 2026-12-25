import { ArrowRight, ArrowUpRight, Megaphone, Quote } from "@/components/icons";

import { SectionHead } from "@/components/home/section-head";
import { VideoPlayer } from "@/components/home/video-block";
import Link from "@/components/ui/link";
import { localHref, tr, youtubeId, type CustomBlockData, type LinksBlock, type NoticeBlock, type TestimonialsBlock, type VideoBlock } from "@/lib/home/blocks";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

const external = (h: string) => !h.startsWith("/");

/** Admin-added homepage blocks, drawn with the cards the homepage already uses. */
export function CustomBlock({ b, locale }: { b: CustomBlockData; locale: Locale }) {
  switch (b.kind) {
    case "notice":
      return <Notice b={b} locale={locale} />;
    case "links":
      return <Links b={b} locale={locale} />;
    case "video":
      return <Video b={b} locale={locale} />;
    case "testimonials":
      return <Testimonials b={b} locale={locale} />;
  }
}

function Video({ b, locale }: { b: VideoBlock; locale: Locale }) {
  const id = youtubeId(b.url);
  if (!id) return null;
  const title = tr(b.titleBn, b.titleEn, locale);
  const text = tr(b.textBn, b.textEn, locale);
  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20" data-block={b.id}>
      <div className="grid items-center gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
        <div>
          {title && <h2 className="font-display text-[1.65rem] leading-tight text-brand-deep sm:text-3xl">{title}</h2>}
          {text && <p className="mt-2 whitespace-pre-line leading-relaxed text-muted-foreground">{text}</p>}
        </div>
        <VideoPlayer id={id} title={title || "YouTube"} playLabel={getDict(locale).home.playVideo} />
      </div>
    </section>
  );
}

function Testimonials({ b, locale }: { b: TestimonialsBlock; locale: Locale }) {
  if (!b.items.length) return null;
  const title = tr(b.titleBn, b.titleEn, locale) || getDict(locale).home.testimonialsTitle;
  return (
    <section className="mx-auto mt-12 max-w-6xl px-4 sm:mt-20" data-block={b.id}>
      <SectionHead title={title} />
      <div className="nd-rail grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {b.items.map((x, i) => {
          const role = tr(x.roleBn, x.roleEn, locale);
          return (
            <figure key={i} className="flex flex-col justify-between gap-5 rounded-3xl border border-border bg-card p-6 shadow-soft">
              <blockquote className="leading-relaxed">
                <Quote className="mb-3 size-5 text-muted-foreground" aria-hidden />
                {tr(x.textBn, x.textEn, locale)}
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-foreground" aria-hidden>
                  {x.name.trim().charAt(0)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{x.name}</span>
                  {role && <span className="block truncate text-sm text-muted-foreground">{role}</span>}
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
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
          <Link
            href={href}
            {...(external(href) ? { target: "_blank", rel: "noopener" } : {})}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-primary shadow-soft transition hover:shadow-hover"
          >
            {label} <ArrowRight className="size-4" />
          </Link>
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
