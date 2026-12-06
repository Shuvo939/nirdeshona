import type { Metadata } from "next";
import { Award, ChevronRight } from "lucide-react";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { EmptyBox } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myCourses } from "@/lib/courses";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCertificatesPage({ params }: PageProps<"/[lang]/dashboard/certificates">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/certificates`);
  const t = getDict(lang);
  const certs = (await myCourses(user.id).catch(() => [])).filter((c) => c.serial);
  return (
    <>
      <PageHero
        title={t.dashboard.certificates}
        text={t.dashboard.pages.certificatesText}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.certificates }]}
      />
      <div className="mx-auto max-w-5xl px-4 pb-6">
        {certs.length === 0 ? (
          <EmptyBox>
            <Award className="mx-auto mb-2 size-8" />
            {t.dashboard.noCerts}
          </EmptyBox>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {certs.map((c) => (
              <li key={c.id}>
                <Link href={href(lang, `/certificates/${c.serial}`)} className="hero-pattern group flex items-center gap-4 rounded-3xl p-5 text-white shadow-soft">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/10">
                    <Award className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="block text-xs text-white/65">
                      {t.dashboard.issued}
                      {c.completedAt ? ` · ${formatDate(c.completedAt, lang)}` : ""} · #{c.serial}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-white/60 transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
