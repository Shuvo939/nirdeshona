import type { Metadata } from "next";
import { ArrowRight, Wrench } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { TOOLS } from "@/components/tools/registry";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/tools">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDict(lang).tools;
  return { title: t.title, description: t.text, alternates: { canonical: `/${lang}/tools`, languages: { bn: "/bn/tools", en: "/en/tools" } } };
}

export default async function ToolsHub({ params }: PageProps<"/[lang]/tools">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.tools;
  return (
    <>
      <PageHero
        title={t.title}
        text={t.text}
        crumbs={[{ label: d.nav.home, href: href(lang, "/") }, { label: t.title }]}
        aside={
          <IconArt>
            <Wrench className="size-[38%]" />
          </IconArt>
        }
      />
      <ul className="mx-auto grid max-w-6xl gap-4 px-4 pb-10 sm:grid-cols-2 lg:grid-cols-4">
        {TOOLS.map((x) => (
          <li key={x.slug}>
            <Link href={href(lang, `/tools/${x.slug}`)} className="group flex h-full flex-col rounded-3xl bg-card p-6 shadow-soft transition hover:-translate-y-0.5">
              <span className="grid size-12 place-items-center rounded-2xl bg-foreground text-background">
                <x.icon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">{t[x.key].short}</h2>
              <p className="mt-1 flex-1 text-sm text-muted-foreground">{t[x.key].text}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
                {t.open} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
