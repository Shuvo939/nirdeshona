import { notFound } from "next/navigation";

import { ADMIN_GROUPS } from "@/components/admin/admin-sections";
import { RoleCapsForm, type CapGroup } from "@/components/admin/role-caps-form";
import { AdminHeader, Card } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { memberRoleCounts, staffLevelCounts } from "@/lib/admin/users";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getSettings, SETTING_KEYS, SETTINGS, type SettingKey } from "@/lib/settings";
import { ROLE_SHARED } from "@/lib/settings/defs";

export const metadata = { title: "Roles & capacities" };

const LEVELS = [
  { id: "teacher", label: "Teacher (staff)", needs: ["teacher", "staff"] },
  { id: "editor", label: "Editor", needs: ["teacher", "staff", "editor"] },
  { id: "admin", label: "Administrator", needs: ["teacher", "staff", "editor", "admin"] },
  { id: "super_admin", label: "Super admin", needs: ["teacher", "staff", "editor", "admin", "owner"] },
] as const;

/**
 * Roles & capacities (super admin): what each member role may do and how much, in one place,
 * and what each staff level opens in the console. Everything here is enforced on the server.
 */
export default async function RolesPage({ params }: PageProps<"/[lang]/admin/roles">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "super_admin");
  const [values, members, staff] = await Promise.all([getSettings(), memberRoleCounts(), staffLevelCounts()]);
  const users = `/${lang}/admin/users`;
  const row = (key: SettingKey, shared = false) => ({ key, ...SETTINGS[key], value: values[key], shared });
  const of = (role: "teacher" | "writer" | "tutor" | "member") => [
    ...SETTING_KEYS.filter((k) => SETTINGS[k].role === role).map((k) => row(k)),
    ...(ROLE_SHARED[role as "member" | "tutor"] ?? []).map((k) => row(k, true)),
  ];
  const groups: CapGroup[] = [
    { id: "teacher", title: "Teacher · instructor", text: "A member given the teacher role: builds their own exams, questions and courses in Studio. Platform staff are not limited by these.", people: { n: members.teacher, href: `${users}?role=member:teacher`, label: "people" }, rows: of("teacher") },
    { id: "writer", title: "Writer", text: "Writes for the blog after an approved application (or a grant on the user page). Editors are not limited.", people: { n: members.writer, href: `${users}?role=member:writer`, label: "people" }, rows: of("writer") },
    { id: "tutor", title: "Tutor", text: "A verified Ni Tutor profile (Tutors page). Applies to tuition posts.", people: { n: members.tutor, href: `${users}?role=member:tutor`, label: "people" }, rows: of("tutor") },
    { id: "member", title: "Every member", text: "Limits that apply to everyone without a staff level.", people: { n: staff.student ?? 0, href: `${users}?role=student`, label: "members" }, rows: of("member") },
  ];

  return (
    <>
      <AdminHeader title="Roles & capacities" text="What each role may do and how much. A person can hold several member roles at once (set them on their user page); the staff level decides what opens in this console." />
      <RoleCapsForm groups={groups} />

      <Card className="mt-6 flex flex-col gap-3">
        <h2 className="font-semibold">Staff levels in the console</h2>
        <p className="text-sm text-muted-foreground">Fixed by design, so a setting can never lock everyone out. Change a person&apos;s level on their user page; super admins are changed in the database only.</p>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {LEVELS.map((l) => {
            const links = ADMIN_GROUPS.flatMap((g) => g.links).filter((x) => (l.needs as readonly string[]).includes(x.need));
            return (
              <div key={l.id} className="rounded-2xl border border-border p-3">
                <p className="flex items-center justify-between font-semibold">
                  {l.label}
                  <Link href={`${users}?role=${l.id}`} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
                    {staff[l.id] ?? 0} →
                  </Link>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{links.length} pages</p>
                <ul className="mt-2 flex flex-wrap gap-1">
                  {links.map((x) => (
                    <li key={x.href} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
                      {x.label}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
