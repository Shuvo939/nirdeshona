import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitProgress } from "@/components/course-kit/pages/progress";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false } };

export default async function EnglishProgressPage({ params }: PageProps<"/[lang]/english-2nd/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitProgress course={await kitContent("eng2")} lang={lang} />;
}
