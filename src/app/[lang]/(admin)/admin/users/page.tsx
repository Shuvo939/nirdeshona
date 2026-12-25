import type { Metadata } from "next";
import { Download, Search } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AddUser } from "@/components/admin/add-user";
import { UserList } from "@/components/admin/user-list";
import { AdminHeader, btnGhost, btnPrimary, Empty, input, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listUsers, USER_SORTS, USER_STATUSES, userStats, type UserSort, type UserStatus } from "@/lib/admin/users";
import { requireRole, ROLES } from "@/lib/auth/session";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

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
  const MEMBER = ["member:teacher", "member:writer", "member:tutor"];
  const role = [...ROLES, ...MEMBER].includes(sp(s, "role") ?? "") ? sp(s, "role") : undefined;
  const status: UserStatus = (USER_STATUSES as readonly string[]).includes(sp(s, "status") ?? "") ? (sp(s, "status") as UserStatus) : "all";
  const sort: UserSort = (USER_SORTS as readonly string[]).includes(sp(s, "sort") ?? "") ? (sp(s, "sort") as UserSort) : "newest";
  const page = pageOf(s);
  const [stats, { rows, hasNext }] = await Promise.all([userStats(), listUsers({ q, role, status, sort, page })]);
  const base = `/${lang}/admin/users`;
  const keep = { q, role, sort };

  const tiles: [UserStatus, string, number, string][] = [
    ["all", "Members", stats.total, `+${formatNumber(stats.newMonth, "en")} in 30 days`],
    ["new", "New this week", stats.newWeek, "joined in 7 days"],
    ["active", "Active", stats.active, "signed in, 7 days"],
    ["staff", "Staff", stats.staff, "teacher and up"],
    ["unverified", "Unverified", stats.unverified, "e-mail not confirmed"],
    ["blocked", "Blocked", stats.blocked, "can't sign in"],
  ];

  return (
    <>
      <AdminHeader
        title="Users"
        text="Find anyone, see everything about an account, change roles, block, verify, sign out or remove. Roles: student < teacher < editor < admin < super admin."
        action={
          <div className="flex flex-wrap gap-2">
            <AddUser base={base} superAdmin={me.role === "super_admin"} />
            <a href={`/api/admin/users/export${qs("", { q, role, status, sort })}`} className={btnGhost}>
              <Download className="size-4" /> Export CSV
            </a>
          </div>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        {tiles.map(([key, label, value, sub]) => (
          <Link
            key={key}
            href={qs(base, { ...keep, status: key })}
            className={cn("min-w-0 rounded-2xl border p-3 transition", status === key ? "border-foreground bg-foreground text-background" : "border-border bg-card")}
          >
            <span className="block text-2xl font-bold tabular-nums">{formatNumber(value, "en")}</span>
            <span className="block truncate text-sm font-medium">{label}</span>
            <span className={cn("block truncate text-[11px]", status === key ? "text-background/70" : "text-muted-foreground")}>{sub}</span>
          </Link>
        ))}
      </div>

      <form method="get" className="mb-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <label className="relative col-span-2 sm:min-w-64 sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder="Name, e-mail or ID" className={cn(input, "h-10 pl-9 pr-11")} />
          <VoiceButton className="absolute right-0.5 top-1/2 -translate-y-1/2" />
        </label>
        <select name="role" defaultValue={role ?? ""} className={cn(input, "h-10 sm:w-36")} aria-label="Role">
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.replace("_", " ")}
            </option>
          ))}
          <option value="member:teacher">teacher (member role)</option>
          <option value="member:writer">writer</option>
          <option value="member:tutor">tutor</option>
        </select>
        <select name="sort" defaultValue={sort} className={cn(input, "h-10 sm:w-40")} aria-label="Sort">
          {USER_SORTS.map((x) => (
            <option key={x} value={x}>
              {SORT_LABEL[x]}
            </option>
          ))}
        </select>
        <input type="hidden" name="status" value={status} />
        <button className={cn(btnPrimary, "col-span-2 h-10 sm:col-span-1")}>Apply</button>
      </form>
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {USER_STATUSES.map((x) => (
          <Link
            key={x}
            href={qs(base, { ...keep, status: x })}
            className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-medium", status === x ? "bg-foreground text-background" : "bg-card")}
          >
            {STATUS_LABEL[x]}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <Empty>No users match.</Empty>
      ) : (
        <UserList base={base} meId={me.id} rows={rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), lastSignInAt: r.lastSignInAt?.toISOString() ?? null }))} />
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { ...keep, status, page: p })} />
    </>
  );
}
