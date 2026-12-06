import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";

import { minutesLabel } from "@/components/course/course-card";
import { CertificateSheet } from "@/components/course/certificate";
import { CertificateViewer } from "@/components/course/certificate-viewer";
import { CopyLinkButton } from "@/components/course/copy-link";
import { site } from "@/config/site";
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
export const revalidate = 86400;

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
  const verifyUrl = `${site.url}/${locale}/certificates/${c.serial}`;
  const qrSvg = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0a3f3c", light: "#ffffff" } });
  const issued = new Date(c.issuedAt);
  const linkedIn =
    "https://www.linkedin.com/profile/add?" +
    new URLSearchParams({
      startTask: "CERTIFICATION_NAME",
      name: c.courseTitle,
      organizationName: "Nirdeshona",
      issueYear: String(issued.getFullYear()),
      issueMonth: String(issued.getMonth() + 1),
      certUrl: verifyUrl,
      certId: c.serial,
    }).toString();

  return (
    <div className="bg-surface px-3 py-8 sm:px-4 sm:py-12 print:bg-white print:p-0">
      <style>{"@media print { @page { size: A4 landscape; margin: 0 } }"}</style>
      <div className="mx-auto flex max-w-[1123px] flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-success/30 bg-success/10 px-5 py-4 print:hidden">
          <p className="flex items-center gap-2 text-sm font-medium text-success">
            <BadgeCheck className="size-5 shrink-0" /> {t.courses.certValid}
          </p>
          <span className="flex flex-wrap gap-2">
            <CopyLinkButton url={verifyUrl} label={t.courses.certShare} done={t.courses.certCopied} />
            <a href={linkedIn} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-sm font-semibold hover:border-primary">
              <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v5.46h-4v-4.84c0-1.15-.02-2.64-1.6-2.64-1.62 0-1.86 1.26-1.86 2.56v4.92h-4v-11Z" />
              </svg> {t.courses.certLinkedIn}
            </a>
          </span>
        </div>

        <CertificateViewer
          sheetId="certificate-sheet"
          fileName={`nirdeshona-certificate-${c.serial}`}
          labels={{ pdf: t.courses.certPdf, png: t.courses.certPng, print: t.courses.certPrint, working: t.courses.certWorking, failed: t.courses.certFailed }}
        >
          <CertificateSheet
            id="certificate-sheet"
            d={{
              brand: t.brand,
              kicker: t.courses.certKicker,
              label: t.courses.certTitle,
              intro: t.courses.certText,
              name: c.nameOnCertificate,
              completed: t.courses.certCompleted,
              course: c.courseTitle,
              duration: minutesLabel(c.minutes, locale),
              date: formatDate(c.issuedAt, locale),
              dateLabel: t.courses.certIssued,
              instructor: row.instructor ?? t.brand,
              instructorLabel: t.courses.instructor,
              serialLabel: t.courses.certSerial,
              serial: c.serial,
              verifyUrl,
              qrSvg,
            }}
          />
        </CertificateViewer>

        <p className="text-center text-sm text-muted-foreground print:hidden">
          <Link href={href(locale, `/courses/${row.slug}`)} className="font-semibold text-primary hover:underline">
            {c.courseTitle}
          </Link>
        </p>
      </div>
    </div>
  );
}
