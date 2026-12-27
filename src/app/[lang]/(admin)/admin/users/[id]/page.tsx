import type { Metadata } from "next";
import { ArrowLeft, Award, ExternalLink, BookOpen, Bookmark, ClipboardList, Flag, Laptop, MessageSquare, Percent, ShieldBan } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { BadgeManager } from "@/components/admin/badge-manager";
import { PlanManager } from "@/components/admin/plan-manager";
import { RevokeSession, UserManage } from "@/components/admin/user-manage";
import { Badge } from "@/components/admin/ui";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getUserDetail, memberRolesFor } from "@/lib/admin/users";
import { requireRole, roleAtLeast } from "@/lib/auth/session";
import { formatDate, formatNumber, isLocale } from "@/lib/i18n/config";
import { awardedBadges } from "@/lib/points";
import { creditBalance } from "@/lib/credits";
import { entitlements, listPlans, planHistory } from "@/lib/plans";
import { profileHref } from "@/lib/profile/link";
import { publicUrl } from "@/lib/storage/url";

export const metadata: Metadata = { robots: { index: false }, title: "User" };

function Section({ title, icon, children, className }: { title: string; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-3xl bg-card p-4 shadow-soft sm:p-5 ${className ?? ""}`}>
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

/** One member, everything in one place: account, actions, profile, devices, learning, comments, history. */
export default async function UserDetail({ params }: PageProps<"/[lang]/admin/users/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "admin");
  const d = await getUserDetail(decodeURIComponent(id));
  if (!d) notFound();
  const { user: u, profile: p } = d;
  const badges = await awardedBadges(u.id).catch(() => []);
  const [credits, ent, allPlans, history, memberRoles] = await Promise.all([creditBalance(u.id), entitlements(u.id), listPlans(), planHistory(u.id), memberRolesFor(u.id)]);
  const nowMs = new Date().getTime();
  const base = `/${lang}/admin/users`;
  // Super admins are managed in the database only.
  const canEdit = u.role !== "super_admin" && (me.role === "super_admin" || !roleAtLeast(u.role, "admin"));
  const avatar = p?.avatarKey ? publicUrl(p.avatarKey) : u.image;
  const en = (x: Date | null | undefined, time = false) => (x ? formatDate(x, "en", time) : "—");

  const stats: [ReactNode, string, number | string][] = [
    [<ClipboardList key="a" className="size-4" />, "Exam attempts", d.counts.attempts],
    [<Percent key="b" className="size-4" />, "Average score", `${d.counts.avg}%`],
    [<BookOpen key="c" className="size-4" />, "Courses", d.courses.length],
    [<Award key="d" className="size-4" />, "Certificates", d.counts.certificates],
    [<MessageSquare key="e" className="size-4" />, "Comments", d.counts.comments],
    [<Bookmark key="f" className="size-4" />, "Saved posts", d.counts.bookmarks],
    [<Flag key="g" className="size-4" />, "Reports filed", d.counts.reportsFiled],
    [<ShieldBan key="h" className="size-4" />, "Reports against", d.counts.reportsAgainst],
  ];

  return (
    <div className="flex flex-col gap-4">
      <Link href={base} className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All users
      </Link>

      <section className="relative overflow-hidden rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <div aria-hidden className="orbit -right-16 -top-20 size-56" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <UserAvatar name={u.name} image={avatar} className="size-16 shrink-0 rounded-2xl text-2xl sm:size-20" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-bold">{u.name}</h1>
            <p className="truncate text-sm text-muted-foreground">
              {u.username && <span className="font-medium text-foreground/80">@{u.username} · </span>}
              {u.email}
            </p>
            <Link href={profileHref(lang, u)} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
              Public profile <ExternalLink className="size-3.5" />
            </Link>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge value="role">{u.role.replace("_", " ")}</Badge>
              {memberRoles.map((r) => (
                <Badge key={r} value={r}>
                  {r}
                </Badge>
              ))}
              {u.banned && <Badge value="closed">blocked{u.banExpires ? ` until ${en(u.banExpires)}` : ""}</Badge>}
              {u.emailVerified ? <Badge value="published">e-mail verified</Badge> : <Badge value="review">unverified</Badge>}
              {d.methods.map((m) => (
                <Badge key={m.provider} value="draft">
                  {m.provider === "credential" ? "password" : m.provider}
                </Badge>
              ))}
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:w-64">
            <Field label="Joined" value={en(u.createdAt)} />
            <Field label="Last sign-in" value={en(u.lastSignInAt, true)} />
            <Field label="Language" value={u.locale === "en" ? "English" : "বাংলা"} />
            <Field label="ID" value={<span className="font-mono text-xs">{u.id}</span>} />
          </dl>
        </div>
        {u.banned && u.banReason && (
          <p className="relative mt-4 rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">
            Blocked {en(u.bannedAt, true)}: {u.banReason}
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([icon, label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl bg-card p-3">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {icon} {label}
            </span>
            <span className="mt-1 block text-xl font-bold tabular-nums">{typeof value === "number" ? formatNumber(value, "en") : value}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title="Manage account">
            <UserManage id={u.id} name={u.name} email={u.email} role={u.role} memberRoles={memberRoles} banned={u.banned} verified={u.emailVerified} note={u.staffNote} self={u.id === me.id} canEdit={canEdit} listHref={base} />
          </Section>
          <Section title="Plan & credits">
            <PlanManager
              userId={u.id}
              current={ent.plan ? `${ent.plan.nameEn}${ent.sub?.endsAt ? ` (until ${en(ent.sub.endsAt)})` : ""}` : "Free"}
              plans={allPlans.map((x) => ({ id: x.id, name: x.nameEn, active: x.active }))}
              usage={ent.rows}
              credits={credits}
              subs={history.subs.map(({ sub, planName }) => ({
                id: sub.id,
                plan: planName,
                status: sub.status,
                source: sub.source,
                startsAt: sub.startsAt.toISOString(),
                endsAt: sub.endsAt?.toISOString() ?? null,
                note: sub.note,
                running: ["active", "trialing"].includes(sub.status) && (!sub.endsAt || sub.endsAt.getTime() > nowMs),
              }))}
            />
          </Section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Section title="Profile">
            <dl className="grid grid-cols-2 gap-3">
              <Field label="Account type" value={p?.accountType} />
              <Field label="Class / level" value={p?.levelSlug} />
              <Field label="Group" value={p?.groupSlug} />
              <Field label="Institution" value={p?.institution} />
              <Field label="District" value={p?.district} />
              <Field label="Phone (private)" value={p?.phone} />
              <Field label="Guardian e-mail" value={p?.guardianEmail} />
              <Field label="Interests" value={p?.interests?.join(", ")} />
            </dl>
            {p?.bio && <p className="mt-3 rounded-2xl bg-muted p-3 text-sm">{p.bio}</p>}
          </Section>

          <Section title={`Signed-in devices (${d.sessions.length})`} icon={<Laptop className="size-4" />}>
            {d.sessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Not signed in anywhere.</p>
            ) : (
              <ul className="divide-y divide-border">
                {d.sessions.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {s.browser} · {s.device}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        Active {en(s.updatedAt, true)} · since {en(s.createdAt)}
                        {s.ip ? ` · ${s.ip}` : ""}
                      </span>
                    </span>
                    {u.id !== me.id && canEdit && <RevokeSession userId={u.id} sessionId={s.id} />}
                  </li>
                ))}
              </ul>
            )}
            {d.devices.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                Known devices:{" "}
                {d.devices
                  .map((x) => x.label)
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
          </Section>
        </div>
      </div>

      <Section title="Badges" icon={<Award className="size-4" />}>
        <BadgeManager userId={u.id} badges={badges} />
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Recent exams" icon={<ClipboardList className="size-4" />}>
          {d.attempts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No exams yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.attempts.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{a.title}</span>
                    <span className="text-xs text-muted-foreground">{en(a.startedAt, true)}</span>
                  </span>
                  {a.status === "graded" ? (
                    <span className="font-semibold tabular-nums">
                      {a.score}/{a.max}
                    </span>
                  ) : (
                    <Badge value={a.status} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Courses" icon={<BookOpen className="size-4" />}>
          {d.courses.length === 0 ? (
            <p className="text-sm text-muted-foreground">Not enrolled in any course.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.courses.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="text-xs text-muted-foreground">Enrolled {en(c.enrolledAt)}</span>
                  </span>
                  {c.serial ? (
                    <Link href={`/${lang}/certificates/${c.serial}`} className="text-xs font-semibold text-success hover:underline">
                      Certificate
                    </Link>
                  ) : c.completedAt ? (
                    <Badge value="published">done</Badge>
                  ) : (
                    <Badge value="draft">in progress</Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Recent comments" icon={<MessageSquare className="size-4" />}>
          {d.comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No comments.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.comments.map((c) => (
                <li key={c.id} className="py-2.5 text-sm">
                  <p className="line-clamp-2">{c.body}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {c.title ?? "—"} · {en(c.createdAt, true)}
                    {c.status !== "visible" ? ` · ${c.status}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link href={`/${lang}/admin/comments?status=all&q=`} className="mt-2 inline-block text-xs font-semibold text-muted-foreground hover:text-foreground">
            Moderate comments →
          </Link>
        </Section>

        <Section title="Account history" icon={<ShieldBan className="size-4" />}>
          {d.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff actions on this account yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.history.map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-mono text-xs">{h.action}</span>
                    {h.meta && typeof h.meta === "object" && "reason" in (h.meta as Record<string, unknown>) ? (
                      <span className="text-muted-foreground"> — {String((h.meta as Record<string, unknown>).reason)}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {h.actor ?? "System"} · {en(h.createdAt, true)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {d.staffActions.length > 0 && (
            <>
              <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Their own staff actions</p>
              <ul className="divide-y divide-border">
                {d.staffActions.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="truncate font-mono">{h.action}</span>
                    <span className="shrink-0 text-muted-foreground">{en(h.createdAt, true)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Section>
      </div>
    </div>
  );
}
