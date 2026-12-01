import { notFound } from "next/navigation";

import { UserRowActions } from "@/components/admin/forms/user-row-actions";
import { AdminHeader, Badge, btnGhost, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listUsersAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export default async function UsersAdmin({ params, searchParams }: PageProps<"/[lang]/admin/users">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "admin");
  const s = await searchParams;
  const q = sp(s, "q");
  const role = sp(s, "role");
  const page = pageOf(s);
  const { rows, hasNext } = await listUsersAdmin(q, role, page);
  const base = `/${lang}/admin/users`;
  return (
    <>
      <AdminHeader title="Users" text="Roles: student < teacher (exams) < editor (+content) < admin (+users) < super admin." />
      <form method="get" className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Name or email" className={cn(input, "max-w-xs")} />
        <select name="role" defaultValue={role ?? ""} className={cn(input, "w-40")}>
          <option value="">All roles</option>
          {["student", "teacher", "editor", "admin", "super_admin"].map((r) => <option key={r}>{r}</option>)}
        </select>
        <button className={btnGhost}>Filter</button>
      </form>
      {rows.length === 0 ? <Empty>No users found.</Empty> : (
        <Table head={["User", "Joined", "Last sign-in", "Role & access"]}>
          {rows.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3">
                <p className="font-semibold">{u.name} {u.banned && <Badge value="closed">blocked</Badge>}</p>
                <p className="text-xs text-muted-foreground">{u.email}{!u.emailVerified && " · unverified"}</p>
              </td>
              <td className="px-4 py-3 text-xs">{formatDate(u.createdAt, "en")}</td>
              <td className="px-4 py-3 text-xs">{u.lastSignInAt ? formatDate(u.lastSignInAt, "en", true) : "—"}</td>
              <td className="px-4 py-3"><UserRowActions userId={u.id} role={u.role} banned={u.banned} self={u.id === me.id} /></td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, role, page: p })} />
    </>
  );
}
