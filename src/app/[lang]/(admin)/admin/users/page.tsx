import type { Metadata } from "next";
import { Download } from "@/components/icons";
import { notFound } from "next/navigation";

import { AddUser } from "@/components/admin/add-user";
import { UserList } from "@/components/admin/user-list";
import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch, FilterSelect } from "@/components/admin/filter-fields";
import { AdminHeader, AdminTabs, btnGhost, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listUsers, USER_SORTS, USER_STATUSES, userStats, type UserSort, type UserStatus } from "@/lib/admin/users";
import { requireRole, ROLES } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";

export const metadata: Metadata = { robots: { index: false }, title: "Users" };

const STATUS_LABEL: Record<UserStatus, string> = {
  all: "All",
  active: "Active (7 days)",
  new: "New (7 days)",
  inactive: "Inactive 30+ days",
  staff: "Staff",
  blocked: "Blocked",
  unverified: "Unverified",
  google: "Google sign-in",
};
const SORT_LABEL: Record<UserSort, string> = { newest: "Newest first", oldest: "Oldest first", last_seen: "Recently seen", name: "Name A–Z" };

export default async function UsersAdmin({ params, searchParams }: PageProps<"/[lang]/admin/users">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "admin");
  const s = await searchParams;
  const q = sp(s, "q")?.slice(0, 100);
  const MEMBER = ["member:teacher", "member:writer"];
  const role = [...ROLES, ...MEMBER].includes(sp(s, "role") ?? "") ? sp(s, "role") : undefined;
  const status: UserStatus = (USER_STATUSES as readonly string[]).includes(sp(s, "status") ?? "") ? (sp(s, "status") as UserStatus) : "all";
  const sort: UserSort = (USER_SORTS as readonly string[]).includes(sp(s, "sort") ?? "") ? (sp(s, "sort") as UserSort) : "newest";
  const page = pageOf(s);
  const [stats, { rows, pages }] = await Promise.all([userStats(), listUsers({ q, role, status, sort, page })]);
  const base = `/${lang}/admin/users`;
  const keep = { q, role, sort };

  const counts: Partial<Record<UserStatus, number>> = {
    all: stats.total,
    new: stats.newWeek,
    active: stats.active,
    staff: stats.staff,
    unverified: stats.unverified,
    blocked: stats.blocked,
  };

  return (
    <>
      <AdminHeader
        title="Users"
        text={`Everyone with an account; ${formatNumber(stats.newMonth, "en")} joined in the last 30 days. Open one to change roles, verify, block or sign out.`}
        tabs={
          <AdminTabs
            label="Users"
            items={USER_STATUSES.map((x) => ({ href: qs(base, { ...keep, status: x === "all" ? undefined : x }), label: STATUS_LABEL[x], count: counts[x], active: status === x }))}
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <AddUser base={base} superAdmin={me.role === "super_admin"} />
            <a href={`/api/admin/users/export${qs("", { q, role, status, sort })}`} className={btnGhost}>
              <Download className="size-4" /> Export CSV
            </a>
          </div>
        }
      />

      <FilterBar keep={["status"]}>
        <FilterSearch value={q} placeholder="Name, e-mail or ID" />
        <FilterSelect name="role" value={role} label="Role">
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.replace("_", " ")}
            </option>
          ))}
          <option value="member:teacher">teacher (member role)</option>
          <option value="member:writer">writer</option>
        </FilterSelect>
        <FilterSelect name="sort" value={sort} label="Order">
          {USER_SORTS.map((x) => (
            <option key={x} value={x}>
              {SORT_LABEL[x]}
            </option>
          ))}
        </FilterSelect>
        <input type="hidden" name="status" value={status} />
      </FilterBar>
      {rows.length === 0 ? (
        <Empty>No users match.</Empty>
      ) : (
        <UserList base={base} meId={me.id} rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastSignInAt: r.lastSignInAt?.toISOString() ?? null }))} />
      )}
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { ...keep, status, page: p })} />
    </>
  );
}
