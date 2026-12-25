import type { Metadata } from "next";
import { ArrowRight, LayoutGrid, ShieldCheck } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { relatedTools } from "@/components/tools/catalog";
import { TOOLS } from "@/components/tools/registry";
import { ToolActions } from "@/components/tools/tool-actions";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => TOOLS.map((x) => ({ lang, tool: x.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/tools/[tool]">): Promise<Metadata> {
  const { lang, tool } = await params;
  const x = TOOLS.find((y) => y.slug === tool);
  if (!isLocale(lang) || !x) return {};
  const t = getDict(lang).tools[x.key];
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/tools/${tool}`, languages: { bn: `/bn/tools/${tool}`, en: `/en/tools/${tool}` } } };
}

export default async function ToolPage({ params }: PageProps<"/[lang]/tools/[tool]">) {
  const { lang, tool } = await params;
  const x = TOOLS.find((y) => y.slug === tool);
  if (!isLocale(lang) || !x) notFound();
  const d = getDict(lang);
  const t = d.tools;
  const H = t.hub;
  return (
    <>
      <PageHero
        title={t[x.key].title}
        text={t[x.key].text}
        crumbs={[{ label: d.nav.home, href: href(lang, "/") }, { label: t.title, href: href(lang, "/tools") }, { label: t[x.key].short }]}
        aside={
          <IconArt>
            <x.icon className="size-[38%]" />
          </IconArt>
        }
      >
        <div className="mt-5">
          <ToolActions slug={x.slug} title={t[x.key].title} labels={{ pin: H.pin, unpin: H.unpin, share: H.share, copied: H.copied }} offline={d.ui.offline} />
        </div>
      </PageHero>
      <div className="mx-auto max-w-6xl px-4 pb-6">{x.render(lang, t)}</div>
      <div className="mx-auto max-w-6xl px-4 pb-12">
        <p className="flex items-center justify-center gap-2 rounded-2xl bg-success-soft px-4 py-3 text-center text-sm font-medium text-success">
          <ShieldCheck className="size-4 shrink-0" /> {t.privacy}
        </p>
        <section className="mt-10" aria-labelledby="related-tools">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="related-tools" className="text-xl font-bold">
              {H.related}
            </h2>
            <Link href={href(lang, "/tools")} className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline">
              <LayoutGrid className="size-4" /> {H.allTools}
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {relatedTools(x.slug).map((y) => (
              <li key={y.slug}>
                <Link href={href(lang, `/tools/${y.slug}`)} className="group flex h-full items-center gap-3 rounded-2xl bg-card p-4 shadow-soft transition hover:-translate-y-0.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-foreground text-background">
                    <y.icon className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t[y.key].short}</span>
                    <span className="block truncate text-xs text-muted-foreground">{t[y.key].text}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
