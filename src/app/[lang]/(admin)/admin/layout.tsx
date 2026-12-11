import { notFound } from "next/navigation";

import { AdminFooter } from "@/components/admin/admin-footer";
import { AdminSidebar, AdminTopBar } from "@/components/admin/admin-nav";
import type { AdminAccess } from "@/components/admin/admin-sections";
import { BrandLogo } from "@/components/layout/brand";
import { HeaderAccount } from "@/components/layout/header-account";
import { headerKit } from "@/components/layout/header";
import { NavProgress } from "@/components/layout/nav-progress";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

/**
 * Staff area with its own shell (not the public header/footer): a slim console header
 * (menu, brand + Admin tag, Jump to, New, View site, account), a grouped sidebar and a small footer.
 * Teachers see the exam tools; editors also content and community; admins also the system.
 */
export default async function AdminLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "teacher");
  const access: AdminAccess = { content: roleAtLeast(user.role, "editor"), admin: roleAtLeast(user.role, "admin"), owner: user.role === "super_admin" };
  const base = `/${lang}/admin`;
  const { accountLabels } = await headerKit(lang);
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <NavProgress />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-2 px-3 sm:px-4">
          <AdminTopBar base={base} access={access} siteHref={`/${lang}`} brand={
              <>
                {/* Phones: the hand mark only, so menu, search, New and the account all fit at 360px. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/apple-icon.png" alt="Nirdeshona" width={32} height={32} className="size-8 rounded-lg sm:hidden" />
                <BrandLogo className="hidden h-9 -translate-y-0.5 sm:block" alt="Nirdeshona" />
              </>
            } />
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <HeaderAccount locale={lang} labels={accountLabels} />
          </div>
        </div>
      </header>
      <div className="admin-ui mx-auto flex w-full max-w-[90rem] flex-1 gap-6 overflow-x-clip px-4 pb-10 pt-4 sm:pt-6">
        <AdminSidebar base={base} access={access} />
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
      <AdminFooter base={base} lang={lang} role={user.role} access={access} />
    </>
  );
}
