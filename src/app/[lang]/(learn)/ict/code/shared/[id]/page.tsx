import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SharedCodeView } from "@/components/ict/studio/shared";
import { PageHero } from "@/components/ui/page-hero";
import { dateText, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { STUDIO } from "@/lib/i18n/ict-studio";
import { sharedCode } from "@/lib/ict/share";

// Asked each time: a link that was ended is closed at once.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shared code", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Somebody's project by its link: to read, run and copy, never to change. */
export default async function SharedCodePage({ params }: PageProps<"/[lang]/ict/code/shared/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const p = await sharedCode(id);
  if (!p) notFound();
  const T = STUDIO[lang];
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-4">
      <PageHero compact className="max-sm:mt-0" title={p.title} text={`${T.kinds[p.kind]} · ${T.changedOn.replace("{d}", dateText(p.updatedAt, lang))}`} />
      <SharedCodeView locale={lang} L={getDict(lang).ict} share={p.id} title={p.title} kind={p.kind} files={p.files} />
    </div>
  );
}
