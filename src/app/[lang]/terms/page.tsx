import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PolicyPage } from "@/components/content/policy-page";
import { terms } from "@/content/pages";
import { isLocale } from "@/lib/i18n/config";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">): Promise<Metadata> {
  const { lang } = await params;
  const doc = terms[isLocale(lang) ? lang : "bn"];
  return { title: doc.title, description: doc.intro, alternates: { canonical: `/${lang}/terms` } };
}

export default async function TermsPage({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <PolicyPage doc={terms[lang]} locale={lang} />;
}
