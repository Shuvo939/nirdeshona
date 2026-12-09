import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CertificatesView } from "@/components/dashboard/certificates-view";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myCertificates } from "@/lib/courses";
import { certQrSvg, certVerifyUrl } from "@/lib/courses/certificate";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCertificatesPage({ params }: PageProps<"/[lang]/dashboard/certificates">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/certificates`);
  const t = getDict(lang);
  const rows = await myCertificates(user.id).catch(() => []);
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
      />
      <CertificatesView certs={certs} lang={lang} L={t.dash.certs} />
    </>
  );
}
