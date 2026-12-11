import { notFound } from "next/navigation";

import { DashboardMobileBar, DashboardSidebar } from "@/components/dashboard/dashboard-nav";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";

/**
 * The dashboard shell: on laptops a sticky sidebar (you, the grouped pages, settings and help)
 * beside the page; on phones a sticky bar with the current page that opens every page as tiles.
 * Each page keeps its own hero; on laptops it sits in a rounded card beside the sidebar.
 */
export default async function DashboardLayout({ children, params }: LayoutProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard`);
  const D = getDict(lang).dashboard;
  const base = `/${lang}/dashboard`;
  return (
    <>
      <DashboardMobileBar base={base} lang={lang} labels={D.nav} groups={D.groups} />
      <div className="mx-auto w-full max-w-7xl lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-6 lg:px-4 lg:pt-6">
        <DashboardSidebar base={base} lang={lang} labels={D.nav} groups={D.groups} user={{ name: user.name, image: user.image, profileHref: profileHref(lang, user) }} />
        <div className="dash-main min-w-0 pb-10">{children}</div>
      </div>
    </>
  );
}
