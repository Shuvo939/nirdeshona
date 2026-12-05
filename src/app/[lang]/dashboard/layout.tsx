import { notFound } from "next/navigation";

import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/** The dashboard and its own pages share one tab bar. */
export default async function DashboardLayout({ children, params }: LayoutProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const D = getDict(lang).dashboard;
  return (
    <>
      <DashboardNav base={`/${lang}/dashboard`} labels={{ ...D.nav }} />
      {children}
    </>
  );
}
