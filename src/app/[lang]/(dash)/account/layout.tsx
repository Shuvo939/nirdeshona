import { notFound } from "next/navigation";

import { DashFrame } from "@/components/dashboard/dash-frame";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

/** Account settings, beside the dashboard sidebar on laptops (components/dashboard/dash-frame.tsx). */
export default async function AccountLayout({ children, params }: LayoutProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/account`);
  return <DashFrame lang={lang} user={user}>{children}</DashFrame>;
}
