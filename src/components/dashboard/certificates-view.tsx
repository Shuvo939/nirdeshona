import { Award, BadgeCheck, CalendarDays, Clock, ExternalLink, Layers } from "@/components/icons";

import { CertificateSheet } from "@/components/course/certificate";
import { CertificateThumb } from "@/components/course/certificate-thumb";
import { CopyLinkButton } from "@/components/course/copy-link";
import Link from "@/components/ui/link";
import { certDuration, linkedInAddUrl } from "@/lib/courses/certificate";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export type CertItem = {
  cert: { id: string; serial: string; nameOnCertificate: string; courseTitle: string; minutes: number; issuedAt: Date };
  instructor: string | null;
  lessons: number;
  verifyUrl: string;
  qrSvg: string;
};

/** The learner's certificates: totals, then a live thumbnail card for each. */
export function CertificatesView({ certs, lang, L }: { certs: CertItem[]; lang: Locale; L: Dict["dash"]["certs"] }) {
  const minutes = certs.reduce((n, c) => n + c.cert.minutes, 0);
  const time =
    minutes >= 60
      ? `${formatNumber(Math.floor(minutes / 60), lang)} ${L.hoursUnit}${minutes % 60 ? ` ${formatNumber(minutes % 60, lang)} ${L.minUnit}` : ""}`
      : `${formatNumber(minutes, lang)} ${L.minUnit}`;

  return (
      <div className="mx-auto max-w-5xl px-4 pb-8">
      {certs.length === 0 ? (
        <div className="rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
          <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-warning-soft text-warning">
            <Award className="size-8" />
          </span>
          <h2 className="mt-4 text-lg font-bold">{L.emptyTitle}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{L.emptyText}</p>
          <Link href={href(lang, "/courses")} className="mt-5 inline-flex min-h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
            {L.browse}
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              [<Award key="a" className="size-4" />, L.count, formatNumber(certs.length, lang)],
              [<Clock key="c" className="size-4" />, L.hours, time],
              [<CalendarDays key="d" className="size-4" />, L.latest, formatDate(certs[0].cert.issuedAt, lang)],
            ].map(([icon, label, value], i) => (
              <div key={i} className="min-w-0 rounded-2xl bg-card p-3 shadow-soft sm:rounded-3xl sm:p-4">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {icon}
                  <span className="truncate">{label}</span>
                </p>
                <p className="mt-1 text-sm font-bold leading-snug sm:text-lg">{value}</p>
              </div>
            ))}
          </div>

          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {certs.map((c) => {
              const page = href(lang, `/certificates/${c.cert.serial}`);
              return (
                <li key={c.cert.id} className="flex flex-col overflow-hidden rounded-3xl bg-card shadow-soft">
                  <Link href={page} className="group block bg-muted p-3 sm:p-4" aria-label={c.cert.courseTitle}>
                    <div className="overflow-hidden rounded-xl shadow-float transition duration-300 group-hover:-translate-y-0.5">
                      <CertificateThumb>
                        <CertificateSheet
                          d={{
                            name: c.cert.nameOnCertificate,
                            course: c.cert.courseTitle,
                            duration: certDuration(c.cert.minutes),
                            lessons: c.lessons,
                            date: formatDate(c.cert.issuedAt, "en"),
                            instructor: c.instructor ?? "Nirdeshona",
                            serial: c.cert.serial,
                            verifyUrl: c.verifyUrl,
                            qrSvg: c.qrSvg,
                          }}
                        />
                      </CertificateThumb>
                    </div>
                  </Link>
                  <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1 text-xs font-semibold text-success">
                        <BadgeCheck className="size-3.5" /> {L.verified}
                      </p>
                      <Link href={page} className="mt-1 line-clamp-2 font-bold leading-snug hover:underline">
                        {c.cert.courseTitle}
                      </Link>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3.5" /> {L.issued} {formatDate(c.cert.issuedAt, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Layers className="size-3.5" /> {formatNumber(c.lessons, lang)} {L.lessons}
                        </span>
                      </p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        {L.credential} <span className="font-mono text-xs font-semibold tracking-wide text-foreground">{c.cert.serial}</span>
                      </p>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      <Link href={page} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-foreground px-4 text-sm font-semibold text-background sm:flex-none">
                        <ExternalLink className="size-4" /> {L.view}
                      </Link>
                      <CopyLinkButton url={c.verifyUrl} label={L.copyLink} done={L.copied} />
                      <a
                        href={linkedInAddUrl(c.cert)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="grid size-10 place-items-center rounded-full border border-border bg-card"
                        aria-label={L.linkedIn}
                        title={L.linkedIn}
                      >
                        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
                          <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1v5.46h-4v-4.84c0-1.15-.02-2.64-1.6-2.64-1.62 0-1.86 1.26-1.86 2.56v4.92h-4v-11Z" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-center text-xs text-muted-foreground">{L.note}</p>
        </>
      )}
    </div>
  );
}
