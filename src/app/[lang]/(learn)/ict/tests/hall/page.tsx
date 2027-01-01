import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitHall } from "@/components/course-kit/pages/hall";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { HALL } from "@/lib/i18n/hall";

export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/ict/tests/hall">): Promise<Metadata> {
  const { lang } = await params;
  const l = isLocale(lang) ? lang : "bn";
  return { title: `${HALL[l].hall} — ${(await kitContent("ict")).labels(l).name}`, robots: { index: false } };
}

export default async function IctHall({ params }: PageProps<"/[lang]/ict/tests/hall">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitHall course={await kitContent("ict")} lang={lang} />;
}
