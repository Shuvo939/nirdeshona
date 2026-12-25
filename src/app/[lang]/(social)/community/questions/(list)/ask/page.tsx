import type { Metadata } from "next";
import { Lightbulb } from "@/components/icons";
import { notFound } from "next/navigation";

import { AskForm } from "@/components/forum/ask-form";
import { CommunityFrame } from "@/components/social/frame";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

export default async function AskPage({ params, searchParams }: PageProps<"/[lang]/community/questions/ask">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireUser(lang, `/${lang}/community/questions/ask`);
  const sp = await searchParams;
  const L = getDict(lang).qa;
  const title = typeof sp.title === "string" ? sp.title.slice(0, 160) : "";
  return (
    <CommunityFrame
      locale={lang}
      right={
        <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-2 flex items-center gap-2 text-base font-semibold">
            <Lightbulb className="size-4 text-warning" /> {L.tipsTitle}
          </h2>
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
            {L.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      }
    >
      <h1 className="text-2xl font-bold">{L.askTitle}</h1>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">{L.askText}</p>
      <AskForm locale={lang} L={L} initialTitle={title} />
    </CommunityFrame>
  );
}
