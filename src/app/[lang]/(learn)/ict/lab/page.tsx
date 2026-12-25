import type { Metadata } from "next";
import { FlaskConical } from "lucide-react";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { CHAPTERS } from "@/lib/ict/content";
import { LAB_LIST } from "@/lib/ict/labs";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/lab">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return { title: `${L.labs} — HSC ICT`, description: L.labsText, alternates: { canonical: `/${lang}/ict/lab` } };
}

/** Every virtual lab, grouped by chapter. */
export default async function LabsPage({ params }: PageProps<"/[lang]/ict/lab">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  return (
    <>
      <PageHero title={L.labs} text={L.labsText} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: base }, { label: L.labs }]} aside={<IconArt><FlaskConical className="size-[38%]" /></IconArt>} />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-2">
        {CHAPTERS.filter((c) => LAB_LIST.some((l) => l.chapter === c.n)).map((c) => (
          <section key={c.n}>
            <h2 className="mb-3 px-1 text-lg font-bold">
              {L.chapter} {formatNumber(c.n, lang)} · {c.title}
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {LAB_LIST.filter((l) => l.chapter === c.n).map((l) => (
                <li key={l.id}>
                  <Link href={`${base}/lab/${l.id}`} className="flex h-full flex-col rounded-3xl bg-card p-5 shadow-soft transition hover:shadow-hover">
                    <FlaskConical className="size-5 text-accent" />
                    <span className="mt-2 font-bold">{L.labNames[l.id]}</span>
                    <span className="mt-1 text-sm text-muted-foreground">{L.labText[l.id]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
