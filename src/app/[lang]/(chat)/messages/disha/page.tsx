import type { Metadata } from "next";

import { DishaPane } from "@/components/help/disha-pane";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export async function generateMetadata({ params }: PageProps<"/[lang]/messages/disha">): Promise<Metadata> {
  const { lang } = await params;
  return { title: getDict(isLocale(lang) ? lang : "bn").help.agent.name, robots: { index: false } };
}

/** Disha as a conversation of the messages page: the right pane on computers, full screen on phones. */
export default async function DishaPage({ params }: PageProps<"/[lang]/messages/disha">) {
  const { lang } = await params;
  const locale = isLocale(lang) ? lang : "bn";
  return <DishaPane locale={locale} labels={getDict(locale).help.agent} backHref={`/${locale}/messages`} />;
}
