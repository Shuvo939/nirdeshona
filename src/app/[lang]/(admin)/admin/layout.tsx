import { notFound, redirect } from "next/navigation";

import { site as siteConfig } from "@/config/site";
import { AdminFooter } from "@/components/admin/admin-footer";
import { AdminSidebar, AdminSubBar, AdminTopBar } from "@/components/admin/admin-nav";
import type { AdminAccess } from "@/components/admin/admin-sections";
import { AdminAccount } from "@/components/admin/admin-user-menu";
import { SitePassClaim } from "@/components/admin/site-switch";
import { headerKit } from "@/components/layout/header";
import { NavProgress } from "@/components/layout/nav-progress";
import { adminTodo } from "@/lib/admin/queries";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

/**
 * Staff area with its own shell (not the public header/footer): a console header (menu, app icon +
 * Admin tag, Jump to, New, View site, messages, bell, the admin's own account menu), a second row
 * (breadcrumb + what is waiting), a grouped sidebar and a small footer.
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
  const [{ accountLabels }, todo] = await Promise.all([headerKit(lang), adminTodo(access.content, access.admin).catch(() => [])]);
  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <NavProgress />
      {access.owner && <SitePassClaim />}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md print:hidden supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-[90rem] items-center gap-1.5 px-3 sm:px-4 lg:h-[4.5rem]">
          <AdminTopBar
            base={base}
            access={access}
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
        <AdminSubBar base={base} access={access} todo={todo} />
      </header>
      {/* nd-phone-edge: on phones every card runs edge to edge, as on the main site (globals.css). */}
      <div className="nd-phone-edge flex-1">
        <div className="admin-ui mx-auto flex w-full max-w-[90rem] flex-1 flex-col gap-6 overflow-x-clip px-4 pb-10 pt-4 sm:pt-6 lg:flex-row">
          <AdminSidebar base={base} access={access} />
          <main id="main" className="min-w-0 flex-1">
            {children}
          </main>
        </div>
      </div>
      <AdminFooter base={base} lang={lang} role={user.role} access={access} />
    </>
  );
}
