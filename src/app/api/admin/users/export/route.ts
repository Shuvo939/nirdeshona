import { logActivity } from "@/lib/audit";
import { exportUsers, USER_SORTS, USER_STATUSES, type UserSort, type UserStatus } from "@/lib/admin/users";
import { getSessionUser, roleAtLeast } from "@/lib/auth/session";

const cell = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : Array.isArray(v) ? v.join(" ") : v == null ? "" : String(v);
  // Quote everything; stop spreadsheet formulas from running.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** CSV of the users matching the current filters (admins only). */
export async function GET(req: Request) {
  const me = await getSessionUser();
  if (!me || !roleAtLeast(me.role, "admin")) return new Response("forbidden", { status: 403 });
  const u = new URL(req.url);
  const status = (USER_STATUSES as readonly string[]).includes(u.searchParams.get("status") ?? "") ? (u.searchParams.get("status") as UserStatus) : "all";
  const sort = (USER_SORTS as readonly string[]).includes(u.searchParams.get("sort") ?? "") ? (u.searchParams.get("sort") as UserSort) : "newest";
  const rows = await exportUsers({ q: u.searchParams.get("q")?.slice(0, 100) || undefined, role: u.searchParams.get("role") || undefined, status, sort });
  const head = [
    "id",
    "name",
    "email",
    "role",
    "blocked",
    "email_verified",
    "joined",
    "last_sign_in",
    "exam_attempts",
    "comments",
    "courses",
    "sign_in_methods",
    "institution",
    "district",
    "class",
    "account_type",
  ];
  const lines = [
    head.join(","),
    ...rows.map((r) =>
      [r.id, r.name, r.email, r.role, r.banned, r.emailVerified, r.createdAt, r.lastSignInAt, r.attempts, r.comments, r.courses, r.providers, r.institution, r.district, r.level, r.accountType]
        .map(cell)
        .join(","),
    ),
  ];
  await logActivity(me.id, "user.export", undefined, { count: rows.length, status, role: u.searchParams.get("role") });
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="nirdeshona-users-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
