import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHall } from "@/components/course-kit/pages/hall";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { HALL } from "@/lib/i18n/hall";

export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/tests/hall">): Promise<Metadata> {
  const { lang } = await params;
  const l = isLocale(lang) ? lang : "bn";
  return { title: `${HALL[l].hall} — ${(await kitContent("eng1")).labels(l).name}`, robots: { index: false } };
}

export default async function EnglishFirstHall({ params }: PageProps<"/[lang]/english-1st/tests/hall">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitHall course={await kitContent("eng1")} lang={lang} />;
}
