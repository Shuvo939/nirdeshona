import type { Metadata } from "next";
import { BadgeCheck, Clock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { minutesLabel } from "@/components/course/course-card";
import { PrintButton } from "@/components/course/print-button";
import { BrandMark } from "@/components/layout/brand";
import { getCertificate } from "@/lib/courses";
import { formatDate, isLocale, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

const SERIAL = /^ND-\d{4}-[A-Z0-9]{8}$/;

async function load(serial: string) {
  const s = decodeURIComponent(serial).toUpperCase();
  return SERIAL.test(s) ? getCertificate(s).catch(() => null) : null;
}

// A certificate never changes once issued (a revoked one disappears within the hour).
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/certificates/[serial]">): Promise<Metadata> {
  const { lang, serial } = await params;
  const row = await load(serial);
  if (!row || !isLocale(lang)) return { title: "—", robots: { index: false } };
  const t = getDict(lang).courses;
  return { title: `${t.certTitle} — ${row.cert.courseTitle}`, description: `${row.cert.nameOnCertificate} · ${row.cert.serial}`, robots: { index: false } };
}

export default async function CertificatePage({ params }: PageProps<"/[lang]/certificates/[serial]">) {
  const { lang, serial } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const row = await load(serial);
  if (!row) notFound();
  const t = getDict(locale);
  const c = row.cert;

  return (
    <div className="bg-surface px-3 py-8 sm:px-4 sm:py-12 print:bg-white print:p-0">
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-success/30 bg-success/10 px-5 py-4 print:hidden">
          <p className="flex items-center gap-2 text-sm font-medium text-success">
            <BadgeCheck className="size-5 shrink-0" /> {t.courses.certValid}
          </p>
          <PrintButton label={t.courses.print} />
        </div>

        {/* The certificate */}
        <article className="cert relative overflow-hidden rounded-3xl border border-border bg-card p-2 shadow-soft print:rounded-none print:border-0 print:shadow-none">
          <div className="relative rounded-[1.25rem] border-2 border-accent/60 px-5 py-10 text-center sm:px-14 sm:py-14">
            <div className="pointer-events-none absolute inset-2 rounded-2xl border border-primary/20" aria-hidden />
            <svg className="pointer-events-none absolute -right-16 -top-16 size-56 text-primary/[0.06]" viewBox="0 0 32 32" aria-hidden>
              <path d="M16 3.5l3.2 9.3 9.3 3.2-9.3 3.2L16 28.5l-3.2-9.3L3.5 16l9.3-3.2z" fill="currentColor" />
            </svg>
            <svg className="pointer-events-none absolute -bottom-20 -left-20 size-64 text-accent/[0.08]" viewBox="0 0 32 32" aria-hidden>
              <path d="M16 3.5l3.2 9.3 9.3 3.2-9.3 3.2L16 28.5l-3.2-9.3L3.5 16l9.3-3.2z" fill="currentColor" />
            </svg>

            <div className="relative flex flex-col items-center">
              <div className="flex items-center gap-2.5">
                <BrandMark className="size-10" />
                <span className="font-display text-2xl text-brand-deep">{t.brand}</span>
              </div>
              <p className="mt-8 text-xs font-semibold uppercase tracking-[0.25em] text-accent">{t.courses.certificate}</p>
              <h1 className="mt-2 text-3xl text-brand-deep sm:text-5xl">{t.courses.certTitle}</h1>
              <p className="mt-7 text-muted-foreground">{t.courses.certText}</p>
              <p className="mt-3 max-w-full break-words border-b-2 border-accent/50 px-4 pb-2 font-display text-3xl text-primary sm:text-4xl">{c.nameOnCertificate}</p>
              <p className="mt-5 text-muted-foreground">{t.courses.certCompleted}</p>
              <p className="mt-2 max-w-xl text-xl font-semibold leading-snug sm:text-2xl">
                <Link href={href(locale, `/courses/${row.slug}`)} className="hover:text-primary">
                  {c.courseTitle}
                </Link>
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="size-4" /> {minutesLabel(c.minutes, locale)}
              </p>

              <div className="mt-10 grid w-full grid-cols-1 gap-6 text-sm sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col items-center gap-1">
                  <span className="font-semibold">{formatDate(c.issuedAt, locale)}</span>
                  <span className="w-32 border-t border-border pt-1 text-xs text-muted-foreground">{t.courses.certIssued}</span>
                </div>
                <div className="order-first flex justify-center sm:order-none">
                  <span className="grid size-24 place-items-center rounded-full bg-accent/90 text-on-accent shadow-soft ring-4 ring-accent/30">
                    <BadgeCheck className="size-11" strokeWidth={1.6} />
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="font-semibold">{row.instructor ?? t.brand}</span>
                  <span className="w-32 border-t border-border pt-1 text-xs text-muted-foreground">{t.courses.instructor}</span>
                </div>
              </div>

              <p className="mt-10 font-mono text-xs tracking-wider text-muted-foreground">
                {t.courses.certSerial}: {c.serial}
              </p>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
