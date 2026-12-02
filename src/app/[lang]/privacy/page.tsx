import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PolicyPage } from "@/components/content/policy-page";
import { privacy } from "@/content/pages";
import { isLocale } from "@/lib/i18n/config";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">): Promise<Metadata> {
  const { lang } = await params;
  const doc = privacy[isLocale(lang) ? lang : "bn"];
  return { title: doc.title, description: doc.intro, alternates: { canonical: `/${lang}/privacy` } };
}

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <PolicyPage doc={privacy[lang]} locale={lang} />;
}
