import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CertificatesView } from "@/components/dashboard/certificates-view";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { Award, ChevronRight, ClipboardCheck, Compass } from "@/components/icons";

import Link from "@/components/ui/link";
import { myCertificates } from "@/lib/courses";
import { myCompetitionCertificates } from "@/lib/exam/competition";
import { certQrSvg, certVerifyUrl } from "@/lib/courses/certificate";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCertificatesPage({ params }: PageProps<"/[lang]/dashboard/certificates">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/certificates`);
  const t = getDict(lang);
  const [rows, comps] = await Promise.all([myCertificates(user.id).catch(() => []), myCompetitionCertificates(user.id).catch(() => [])]);
  const L = t.dash.certs;
  const certs = await Promise.all(
    rows.map(async (r) => {
      const verifyUrl = certVerifyUrl(r.cert.serial);
      return { ...r, verifyUrl, qrSvg: await certQrSvg(verifyUrl) };
    }),
  );
  return (
    <>
      <PageHero
        title={t.dashboard.certificates}
        text={t.dashboard.pages.certificatesText}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.certificates }]}
      >
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Link href={href(lang, "/courses")} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-soft">
            <Compass className="size-4" /> {t.courses.browse}
          </Link>
          <Link href={href(lang, "/exams")} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold shadow-soft">
            <ClipboardCheck className="size-4" /> {t.dashboard.actions.exam}
          </Link>
        </div>
      </PageHero>
      {(certs.length > 0 || comps.length === 0) && <CertificatesView certs={certs} lang={lang} L={L} />}
      {comps.length > 0 && (
        <section className="mx-auto mt-6 max-w-6xl px-4">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
            {L.compTitle}
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">{formatNumber(comps.length, lang)}</span>
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {comps.map(({ cert: c }) => (
              <li key={c.serial}>
                <Link href={href(lang, `/certificates/${c.serial}`)} className="flex items-center gap-3 rounded-3xl bg-card p-4 shadow-soft hover:bg-muted/40">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${c.kind === "merit" ? "bg-foreground text-background" : "bg-muted"}`}>
                    <Award className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.examTitle}</span>
                    <span className="block text-sm text-muted-foreground">
                      {c.kind === "merit" ? L.merit : L.participation} · {L.place.replace("{r}", formatNumber(c.rank, lang))} · {formatDate(c.issuedAt, lang)}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
