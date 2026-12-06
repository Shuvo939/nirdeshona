import { notFound } from "next/navigation";

import { AdminNav } from "@/components/admin/admin-nav";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

// Staff area. Teachers see the exam tools; editors also get content; admins also get users and activity.
export default async function AdminLayout({ children, params }: LayoutProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "teacher");
  return (
    <div className="admin-ui mx-auto flex max-w-7xl flex-col gap-5 overflow-x-clip px-4 pb-10 pt-3 sm:pt-6 lg:flex-row lg:gap-6">
      <AdminNav
        base={`/${lang}/admin`}
        canContent={roleAtLeast(user.role, "editor")}
        canAdmin={roleAtLeast(user.role, "admin")}
        canOwner={user.role === "super_admin"}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
