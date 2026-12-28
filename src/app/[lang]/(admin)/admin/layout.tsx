import { notFound, redirect } from "next/navigation";

import { site as siteConfig } from "@/config/site";
import { AdminFooter } from "@/components/admin/admin-footer";
import { AdminSidebar, AdminTopBar } from "@/components/admin/admin-nav";
import { AdminAccessProvider } from "@/components/admin/admin-place";
import type { AdminAccess } from "@/components/admin/admin-sections";
import { AdminAccount } from "@/components/admin/admin-user-menu";
import { SitePassClaim } from "@/components/admin/site-switch";
import { headerKit } from "@/components/layout/header";
import { NavProgress } from "@/components/layout/nav-progress";
import { SideShell } from "@/components/ui/side-shell";
import { adminWaiting } from "@/lib/admin/waiting";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

/**
 * Staff area with its own shell (not the public header/footer): a console header (menu, app icon +
 * Admin tag, Jump to, New, View site, messages, bell, the admin's own account menu), the menu by area
 * in a full-height sidebar, and a small footer under the page only.
 * Who it is for: platform staff only (teacher level and up, by users.role). Teachers see the exam
 * tools; editors also content and community; admins also people and the system; the super admin
 * everything. Instructors, writers and tutors work on the main site (Studio); everyday queue work
 * is also on the main site (Dashboard → Today's work).
 */
export default async function AdminLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "teacher");
  // The console is for platform staff. Instructors (teacher through a member role) work in Studio.
  if (user.instructorOnly) redirect(`${siteConfig.url}/${lang}/dashboard/studio`);
  const access: AdminAccess = { content: roleAtLeast(user.role, "editor"), admin: roleAtLeast(user.role, "admin"), owner: user.role === "super_admin", staff: !user.instructorOnly };
  const base = `/${lang}/admin`;
  // Not awaited: the numbers join the menu when they are ready.
  const waiting = adminWaiting(access);
  const { accountLabels } = await headerKit(lang);
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <NavProgress />
      {access.owner && <SitePassClaim />}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="flex h-(--header-h) items-center gap-1.5 px-3 sm:px-4 lg:px-6">
          <AdminTopBar
            base={base}
            access={access}
            waiting={waiting}
            siteHref={`${siteConfig.url}/${lang}`}
            brand={
              // The app icon (same as the favicon): the logo signed-in people see everywhere.
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/apple-icon.png" alt="Nirdeshona" width={40} height={40} className="size-9 rounded-xl lg:size-10" />
            }
          />
          <div className="flex shrink-0 items-center gap-1.5">
            <AdminAccount
              user={{ name: user.name, email: user.email, image: user.image, role: user.role }}
              lang={lang}
              access={access}
              labels={{ messages: accountLabels.messages, notifications: accountLabels.notifications }}
            />
          </div>
        </div>
      </header>
      {/* The menu is full height at the left edge; the page and the small footer share the column beside it.
          nd-phone-edge: on phones every card runs edge to edge, as on the main site (globals.css). */}
      <div className="nd-phone-edge flex flex-1 flex-col">
        <SideShell
          label="Admin menu"
          sidebar={<AdminSidebar base={base} access={access} waiting={waiting} />}
          footer={<AdminFooter base={base} lang={lang} role={user.role} access={access} />}
          className="max-lg:min-h-[calc(100dvh-var(--header-h))]"
        >
          <AdminAccessProvider value={access}>
          <main id="main" className="admin-ui mx-auto w-full min-w-0 max-w-[80rem] flex-1 overflow-x-clip px-4 pb-10 pt-4 sm:pt-6 lg:px-6">
            {children}
          </main>
          </AdminAccessProvider>
        </SideShell>
      </div>
    </>
  );
}
