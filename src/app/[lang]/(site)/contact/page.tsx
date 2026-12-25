import type { Metadata } from "next";
import { Clock, Flag, Mail, MapPin } from "@/components/icons";
import { notFound } from "next/navigation";

import { ContactForm } from "@/components/contact/contact-form";
import { PageHero } from "@/components/ui/page-hero";
import { site } from "@/config/site";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { TINTS } from "@/lib/content/tint";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  const t = getDict(isLocale(lang) ? lang : "bn");
  return { title: t.contact.title, description: t.contact.text, alternates: { canonical: `/${lang}/contact` } };
}

export default async function ContactPage({ params, searchParams }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const t = getDict(lang);
  const topic = typeof sp.topic === "string" ? sp.topic : undefined;
  const page = typeof sp.page === "string" && sp.page.startsWith("/") ? sp.page.slice(0, 300) : undefined;
  const report = topic === "report";
  // "Report / suggest a correction" from a post's ⋯ menu pre-fills the post ID and a short template.
  const message = typeof sp.message === "string" ? sp.message.slice(0, 1000) : undefined;
  const user = await getSessionUser();

  const info = [
    { icon: <Mail className="size-5" />, title: t.contact.emailUs, text: site.email, href: `mailto:${site.email}` },
    { icon: <Clock className="size-5" />, title: t.contact.responseTime, text: t.contact.responseTimeText },
    { icon: <MapPin className="size-5" />, title: t.contact.location, text: t.contact.locationText },
  ];

  return (
    <>
      <PageHero
        title={report ? t.contact.reportTitle : t.contact.title}
        text={report ? t.contact.reportText : t.contact.text}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: report ? t.contact.reportTitle : t.contact.title }]}
      />
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8">
          <ContactForm
            defaults={{ topic, page, message, name: user?.name, email: user?.email }}
            labels={{
              ...t.contact,
              captcha: t.auth.captcha,
              captchaWrong: t.auth.captchaWrong,
              reload: t.auth.reload,
              securityCheck: t.auth.securityCheck,
              captchaRetry: t.auth.captchaRetry,
              error: t.auth.error,
            }}
          />
        </div>
        <aside className="flex flex-col gap-4">
          {info.map((i, n) => (
            <div key={i.title} className="flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
              <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${TINTS[(n + 1) % TINTS.length]}`}>{i.icon}</span>
              <span className="min-w-0">
                <span className="block text-sm text-muted-foreground">{i.title}</span>
                {i.href ? (
                  <a href={i.href} className="block break-all font-semibold hover:text-primary">
                    {i.text}
                  </a>
                ) : (
                  <span className="block font-semibold">{i.text}</span>
                )}
              </span>
            </div>
          ))}
          {!report && (
            <a href={`${href(lang, "/contact")}?topic=report`} className="flex items-start gap-4 rounded-3xl border border-accent/40 bg-accent-soft p-5 transition">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card text-accent">
                <Flag className="size-5" />
              </span>
              <span>
                <span className="block font-semibold">{t.contact.reportTitle}</span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{t.contact.reportText}</span>
              </span>
            </a>
          )}
        </aside>
      </div>
    </>
  );
}
