import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitOwnExam } from "@/components/course-kit/pages/tests";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";
import { CENTRE } from "@/lib/i18n/exam-centre";

export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/tests/own">): Promise<Metadata> {
  const { lang } = await params;
  const l = isLocale(lang) ? lang : "bn";
  return { title: `${CENTRE[l].ownTitle} — ${(await kitContent("eng1")).labels(l).name}`, robots: { index: false } };
}

export default async function EnglishOwnExam({ params }: PageProps<"/[lang]/english-1st/tests/own">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitOwnExam course={await kitContent("eng1")} lang={lang} />;
}
