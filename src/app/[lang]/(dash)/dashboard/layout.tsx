import { notFound } from "next/navigation";

import { DashFrame } from "@/components/dashboard/dash-frame";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

/** The dashboard pages, beside the dashboard sidebar on laptops (components/dashboard/dash-frame.tsx). */
export default async function DashboardLayout({ children, params }: LayoutProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard`);
  return <DashFrame lang={lang} user={user}>{children}</DashFrame>;
}
