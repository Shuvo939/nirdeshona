import type { Metadata } from "next";
import { Award, BadgeCheck, BookOpen, CalendarDays, Clock, Fingerprint, GraduationCap, Layers, ShieldCheck, User } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { CertificateSheet } from "@/components/course/certificate";
import { CertificateShare } from "@/components/course/certificate-share";
import { CertificateViewer } from "@/components/course/certificate-viewer";
import { getCertificate } from "@/lib/courses";
import { certDuration as duration, certQrSvg, certVerifyUrl, linkedInAddUrl } from "@/lib/courses/certificate";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { profileHref } from "@/lib/profile/link";
import { href } from "@/lib/utils";

const SERIAL = /^ND-\d{4}-[A-Z0-9]{8}$/;

async function load(serial: string) {
  const s = decodeURIComponent(serial).toUpperCase();
  return SERIAL.test(s) ? getCertificate(s).catch(() => null) : null;
}

/** Certificates are always in English: "3 hours 20 minutes". */
// A certificate never changes once issued (a revoked one disappears within the hour).
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/[lang]/certificates/[serial]">): Promise<Metadata> {
  const { serial } = await params;
  const row = await load(serial);
  if (!row) return { title: "Certificate not found", robots: { index: false } };
  return {
    title: `Certificate of Completion — ${row.cert.courseTitle}`,
    description: `${row.cert.nameOnCertificate} completed “${row.cert.courseTitle}” on Nirdeshona. Credential ID ${row.cert.serial}.`,
    robots: { index: false },
  };
}

export default async function CertificatePage({ params }: PageProps<"/[lang]/certificates/[serial]">) {
  const { lang, serial } = await params;
  if (!isLocale(lang)) notFound();
  const row = await load(serial);
  if (!row) notFound();
  const c = row.cert;
  // One address for every language: certificates are English-only.
  const verifyUrl = certVerifyUrl(c.serial);
  const qrSvg = await certQrSvg(verifyUrl);
  const date = formatDate(c.issuedAt, "en");
  const instructor = row.instructor ?? "Nirdeshona";
  const linkedIn = linkedInAddUrl(c);

  const facts: [ReactNode, string, ReactNode][] = [
    [<User key="u" className="size-4" />, "Awarded to", row.recipientUsername ? <Link href={profileHref(lang, { id: c.userId, username: row.recipientUsername })} className="hover:underline">{c.nameOnCertificate}</Link> : c.nameOnCertificate],
    [<BookOpen key="b" className="size-4" />, "Course", <Link key="c" href={href(lang, `/courses/${row.slug}`)} className="hover:underline">{c.courseTitle}</Link>],
    [<CalendarDays key="d" className="size-4" />, "Issued on", date],
    [<Clock key="t" className="size-4" />, "Course length", duration(c.minutes)],
    [<Layers key="l" className="size-4" />, "Lessons", String(row.lessons)],
    [<GraduationCap key="g" className="size-4" />, "Instructor", instructor],
    [<Fingerprint key="f" className="size-4" />, "Credential ID", <span key="s" className="font-mono tracking-wide">{c.serial}</span>],
    [<ShieldCheck key="i" className="size-4" />, "Issued by", "Nirdeshona · nirdeshona.com"],
  ];

  return (
    <div lang="en" className="px-3 py-6 sm:px-4 sm:py-10 print:bg-white print:p-0">
      <style>{"@media print { @page { size: A4 landscape; margin: 0 } }"}</style>
      <div className="mx-auto flex max-w-[1123px] flex-col gap-5">
        <section className="overflow-hidden rounded-3xl bg-card shadow-soft print:hidden">
          <div className="flex items-start gap-3.5 border-b border-border p-5 sm:items-center sm:p-6">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-success-soft text-success">
              <BadgeCheck className="size-7" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-success">Verified certificate</p>
              <h1 className="mt-0.5 text-xl font-bold leading-snug sm:text-2xl">
                {c.nameOnCertificate} completed <span className="whitespace-nowrap">“{c.courseTitle}”</span>
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">This certificate was issued by Nirdeshona and is genuine. Anyone can check it at this address.</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
            {facts.map(([icon, label, value]) => (
              <div key={label} className="flex items-start gap-2.5 bg-card px-4 py-3 sm:gap-3 sm:px-5 sm:py-3.5">
                <span className="mt-0.5 text-muted-foreground">{icon}</span>
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-words text-sm font-semibold leading-snug sm:text-[15px]">{value}</dd>
                </div>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-3 border-t border-border p-5 sm:p-6">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Award className="size-4" /> Share your achievement
            </p>
            <CertificateShare url={verifyUrl} title={c.courseTitle} linkedInAdd={linkedIn} />
          </div>
        </section>

        <CertificateViewer
          sheetId="certificate-sheet"
          fileName={`Nirdeshona Certificate - ${c.courseTitle} - ${c.serial}`}
          labels={{ pdf: "Download PDF", png: "Image (PNG)", print: "Print", working: "Preparing…", failed: "Couldn't create the file. Use Print and choose “Save as PDF”." }}
        >
          <CertificateSheet
            id="certificate-sheet"
            d={{ name: c.nameOnCertificate, course: c.courseTitle, duration: duration(c.minutes), lessons: row.lessons, date, instructor, serial: c.serial, verifyUrl, qrSvg }}
          />
        </CertificateViewer>

        <p className="text-center text-sm text-muted-foreground print:hidden">
          Want one too?{" "}
          <Link href={href(lang, "/courses")} className="font-semibold text-foreground hover:underline">
            Browse courses on Nirdeshona →
          </Link>
        </p>
      </div>
    </div>
  );
}
