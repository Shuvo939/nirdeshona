import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { TOOLS } from "@/components/tools/registry";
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
      />
      <div className="mx-auto max-w-6xl px-4 pb-6">{x.render(lang, t)}</div>
      <div className="mx-auto max-w-6xl px-4 pb-10">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4" /> {t.privacy}
        </p>
        <nav className="mt-6 flex flex-wrap gap-2" aria-label={t.title}>
          {TOOLS.filter((y) => y.slug !== x.slug).map((y) => (
            <Link key={y.slug} href={href(lang, `/tools/${y.slug}`)} className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2 text-sm font-medium shadow-soft hover:bg-muted">
              <y.icon className="size-4" /> {t[y.key].short}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
