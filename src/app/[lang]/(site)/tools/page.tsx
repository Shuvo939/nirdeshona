import type { Metadata } from "next";
import { CloudDownload, Gift, ShieldCheck, Wrench } from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { TOOL_CATALOG } from "@/components/tools/catalog";
import { ToolsHub } from "@/components/tools/hub";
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

export default async function ToolsHubPage({ params }: PageProps<"/[lang]/tools">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const d = getDict(lang);
  const t = d.tools;
  const H = t.hub;
  const items = TOOL_CATALOG.map((x) => ({ slug: x.slug, short: t[x.key].short, text: t[x.key].text, href: href(lang, `/tools/${x.slug}`) }));
  const perks = [
    { icon: Gift, label: H.free },
    { icon: ShieldCheck, label: H.private },
    { icon: CloudDownload, label: H.offline },
  ];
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
      >
        <ul className="mt-5 flex flex-wrap gap-2">
          {perks.map((p) => (
            <li key={p.label} className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-xs font-semibold shadow-soft">
              <p.icon className="size-3.5" /> {p.label}
            </li>
          ))}
        </ul>
      </PageHero>
      <ToolsHub items={items} bn={lang === "bn"} labels={{ searchPh: H.searchPh, all: H.all, cats: H.cats, favorites: H.favorites, recent: H.recent, none: H.none, count: H.count, isNew: H.isNew, pin: H.pin, unpin: H.unpin, open: t.open }} />
    </>
  );
}
