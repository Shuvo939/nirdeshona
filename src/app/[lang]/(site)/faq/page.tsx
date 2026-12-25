import type { Metadata } from "next";
import { ChevronDown, MessageCircleQuestion } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { PageHero } from "@/components/ui/page-hero";
import { faqEntries } from "@/lib/forum";
import { faq } from "@/content/pages";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/faq">): Promise<Metadata> {
  const { lang } = await params;
  const d = faq[isLocale(lang) ? lang : "bn"];
  return { title: d.title, description: d.intro, alternates: { canonical: `/${lang}/faq` } };
}

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const d = faq[lang];
  const community = await faqEntries(40).catch(() => []);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      ...d.groups.flatMap((g) => g.items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } }))),
      ...community.filter((i) => i.answer).map((i) => ({ "@type": "Question", name: i.title, acceptedAnswer: { "@type": "Answer", text: i.answer } })),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageHero title={d.title} text={d.intro} crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: d.title }]} narrow />
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4">
        {d.groups.map((g) => (
          <section key={g.title}>
            <h2 className="mb-3 font-display text-xl text-brand-deep">{g.title}</h2>
            <div className="flex flex-col gap-2.5">
              {g.items.map((i) => (
                <details key={i.q} className="group rounded-2xl border border-border bg-card shadow-soft open:border-primary/30">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {i.q}
                    <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180 group-open:text-primary" />
                  </summary>
                  <p className="px-5 pb-5 leading-relaxed text-muted-foreground">{i.a}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        {community.length > 0 && (
          <section>
            <h2 className="mb-3 font-display text-xl text-brand-deep">{t.qa.faqSection}</h2>
            <div className="flex flex-col gap-2.5">
              {community.map((i) => (
                <details key={i.id} className="group rounded-2xl border border-border bg-card shadow-soft open:border-primary/30">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                    {i.title}
                    <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180 group-open:text-primary" />
                  </summary>
                  <div className="px-5 pb-5">
                    {i.answer && <Markdown className="prose-nd max-w-none text-[15px] text-muted-foreground">{i.answer}</Markdown>}
                    <Link href={href(lang, `/community/questions/${i.id}`)} className="mt-2 inline-block text-sm font-semibold underline">
                      {t.qa.faqOpen}
                    </Link>
                  </div>
                </details>
              ))}
            </div>
            <Link href={href(lang, "/community/questions/ask")} className="mt-4 inline-flex h-10 items-center rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-foreground/[0.05]">
              {t.qa.faqAsk}
            </Link>
          </section>
        )}
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-secondary/60 p-6 text-center sm:flex-row sm:text-left">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-soft">
            <MessageCircleQuestion className="size-6" />
          </span>
          <p className="flex-1 text-foreground/85">{t.contact.text}</p>
          <Link href={href(lang, "/contact")} className="shrink-0 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
            {t.contact.title}
          </Link>
        </div>
      </div>
    </>
  );
}
