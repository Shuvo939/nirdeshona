import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitProgress } from "@/components/course-kit/pages/progress";
import { kitContent } from "@/lib/course-kit/all";
import { isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false } };

export default async function EnglishFirstProgressPage({ params }: PageProps<"/[lang]/english-1st/progress">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitProgress course={await kitContent("eng1")} lang={lang} />;
}
