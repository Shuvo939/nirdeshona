import type { Metadata } from "next";
import { ArrowUpRight, BookOpenCheck, ClipboardCheck, ClipboardList, Eye, GraduationCap, ListChecks, PenLine, Plus, School, Star, Users } from "lucide-react";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import Link from "@/components/ui/link";
import { PageHero } from "@/components/ui/page-hero";
import { MEMBER_ROLES } from "@/lib/auth/member-roles";
import { requireUser, roleAtLeast } from "@/lib/auth/session";
import { myPosts } from "@/lib/blog/queries";
import { TINTS } from "@/lib/content/tint";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { teachingSummary, tutoringSummary } from "@/lib/studio";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

const APPLY: Record<(typeof MEMBER_ROLES)[number], string> = { teacher: "/work-with-us", writer: "/dashboard/studio/writing", tutor: "/study/tutor" };

/**
 * Studio: the maker's side of the normal panel (Udemy's instructor view, Medium's stories). One
 * section per member role the person has; the console's editors open from here. Learning stays
 * in the dashboard, platform work in the admin.
 */
export default async function StudioPage({ params }: PageProps<"/[lang]/dashboard/studio">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/studio`);
  const t = getDict(lang);
  const S = t.studio;
  const R = t.userMenu.memberRoles;
  const n = (v: number) => formatNumber(v, lang);
  const has = (r: (typeof MEMBER_ROLES)[number]) => user.roles.includes(r);

  const [teach, posts, tutor] = await Promise.all([
    has("teacher") ? teachingSummary(user.id) : null,
    has("writer") ? myPosts(user.id) : null,
    has("tutor") ? tutoringSummary(user.id) : null,
  ]);
  // Writing for the blog is by invitation now (members post in the feed), so it isn't offered here.
  const missing = (MEMBER_ROLES.filter((r) => !has(r))).filter((r) => r !== "writer");

  return (
    <>
      <PageHero title={S.title} text={S.text} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: S.title }]} />

      <div className="flex flex-col gap-6 px-4 lg:px-0">
        {/* Roles: several at once, plus the staff level when there is one. */}
        <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
          <h2 className="text-sm font-semibold text-muted-foreground">{S.myRoles}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {user.roles.map((r) => (
              <span key={r} className="rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
                {R[r]}
              </span>
            ))}
            {/* A staff level that opens more than a granted teacher's exam tools. */}
            {roleAtLeast(user.actualRole, "editor") && (
              <span className="rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-border">
                {S.staffLevel}: {t.shell.roles[user.actualRole] ?? user.actualRole}
              </span>
            )}
          </div>
          {!user.roles.length && <p className="mt-3 text-sm text-muted-foreground">{S.empty}</p>}
          {missing.length > 0 && (
            <>
              {user.roles.length > 0 && <p className="mt-3 text-sm text-muted-foreground">{S.rolesNote}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {missing.map((r) => (
                  <Link key={r} href={href(lang, APPLY[r])} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium hover:bg-muted/70">
                    <Plus className="size-3.5" /> {S.apply[r]}
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>

        {teach && (
          <Section title={S.teaching} text={S.teachingText} icon={<GraduationCap className="size-5" />}>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              <Tile icon={<ListChecks className="size-5" />} label={`${S.questions} · ${S.live} ${n(teach.questions.live)}`} value={n(teach.questions.total)} tint={TINTS[0]!} />
              <Tile icon={<ClipboardList className="size-5" />} label={S.exams} value={n(teach.exams.length)} tint={TINTS[1]!} />
              <Tile icon={<Users className="size-5" />} label={S.attempts} value={n(teach.attempts)} tint={TINTS[2]!} />
              <Tile icon={<GraduationCap className="size-5" />} label={`${S.courses} · ${S.students} ${n(teach.students)}`} value={n(teach.courses.length)} tint={TINTS[3]!} />
            </div>
            {(teach.questions.waiting > 0 || teach.questions.drafts > 0) && (
              <p className="text-sm text-muted-foreground">
                {S.waiting}: {n(teach.questions.waiting)} · {S.drafts}: {n(teach.questions.drafts)}
              </p>
            )}
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
              <Action href={href(lang, "/dashboard/studio/exams/new")} icon={<Plus className="size-4" />} primary>
                {S.newExam}
              </Action>
              <Action href={href(lang, "/dashboard/studio/questions/new")} icon={<Plus className="size-4" />}>
                {S.newQuestion}
              </Action>
              <Action href={href(lang, "/dashboard/studio/questions")} icon={<ListChecks className="size-4" />}>
                {t.studio.q.myQuestions}
              </Action>
              <Action href={href(lang, "/dashboard/studio/courses/new")} icon={<Plus className="size-4" />}>
                {S.newCourse}
              </Action>
              <Action href={href(lang, "/dashboard/studio/courses")} icon={<GraduationCap className="size-4" />}>
                {S.cs.title}
              </Action>
              <Action href={href(lang, "/dashboard/work#grade")} icon={<ClipboardCheck className="size-4" />}>
                {S.review}
              </Action>
            </div>

            <List empty={S.noExams}>
              {teach.exams.slice(0, 6).map((e) => (
                <Row key={e.id} href={href(lang, `/dashboard/studio/exams/${e.id}`)} title={e.title} chips={[S.status[e.status as keyof typeof S.status] ?? e.status, S.mode[e.mode as keyof typeof S.mode] ?? e.mode]}>
                  <span>
                    {n(e.attempts)} {S.attempts}
                  </span>
                  {e.avgPercent != null && (
                    <span>
                      {S.avg} {n(e.avgPercent)}%
                    </span>
                  )}
                </Row>
              ))}
            </List>
            {teach.courses.length > 0 && (
              <List empty={S.noCourses}>
                {/* Courses open in Studio's course editor. */}
                {teach.courses.slice(0, 6).map((c) => (
                  <Row key={c.id} href={href(lang, `/dashboard/studio/courses/${c.id}`)} title={c.title} chips={[S.status[c.status as keyof typeof S.status] ?? c.status]}>
                    <span>
                      {n(c.students)} {S.students}
                    </span>
                    <span>
                      {n(c.completed)} {S.completed}
                    </span>
                  </Row>
                ))}
              </List>
            )}
          </Section>
        )}

        {posts && (
          <Section title={S.writing} text={S.writingText} icon={<PenLine className="size-5" />}>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <Tile icon={<BookOpenCheck className="size-5" />} label={S.published} value={n(posts.filter((p) => p.status === "published").length)} tint={TINTS[4]!} />
              <Tile icon={<PenLine className="size-5" />} label={S.inReview} value={n(posts.filter((p) => p.status === "review").length)} tint={TINTS[5]!} />
              <Tile icon={<Eye className="size-5" />} label={S.views} value={n(posts.reduce((a, p) => a + (p.views ?? 0), 0))} tint={TINTS[0]!} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Action href={href(lang, "/dashboard/studio/writing/new")} icon={<Plus className="size-4" />} primary>
                {S.newPost}
              </Action>
              <Action href={href(lang, "/dashboard/studio/writing")} icon={<ArrowUpRight className="size-4" />}>
                {S.allPosts}
              </Action>
            </div>
            <List empty={S.noPosts}>
              {posts.slice(0, 5).map((p) => (
                <Row key={p.id} href={href(lang, `/dashboard/studio/writing/${p.id}`)} title={p.title} chips={[S.status[p.status as keyof typeof S.status] ?? (p.status === "review" ? S.inReview : p.status)]}>
                  <span>
                    {n(p.views ?? 0)} {S.views}
                  </span>
                </Row>
              ))}
            </List>
          </Section>
        )}

        {tutor && (
          <Section title={S.tutoring} text={S.tutoringText} icon={<School className="size-5" />}>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              <Tile icon={<Star className="size-5" />} label={`${S.rating} · ${n(tutor.reviews)} ${S.reviews}`} value={tutor.rating == null ? "—" : n(tutor.rating)} tint={TINTS[1]!} />
              <Tile icon={<ClipboardList className="size-5" />} label={S.applied} value={n(tutor.applications.sent)} tint={TINTS[2]!} />
              <Tile icon={<ListChecks className="size-5" />} label={S.shortlisted} value={n(tutor.applications.shortlisted)} tint={TINTS[3]!} />
              <Tile icon={<Users className="size-5" />} label={S.hired} value={n(tutor.applications.hired)} tint={TINTS[4]!} />
            </div>
            {tutor.profile && (
              <p className="text-sm text-muted-foreground">
                {S.code}: <span className="font-mono font-semibold text-foreground">{tutor.profile.code}</span> · {S.profileStatus[tutor.profile.status as keyof typeof S.profileStatus] ?? tutor.profile.status}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {tutor.profile && (
                <Action href={href(lang, `/tutors/${tutor.profile.code}`)} icon={<ArrowUpRight className="size-4" />} primary>
                  {S.tutorProfile}
                </Action>
              )}
              <Action href={href(lang, "/tuition")} icon={<School className="size-4" />}>
                {S.findTuition}
              </Action>
            </div>
          </Section>
        )}
      </div>
    </>
  );
}

/** A compact number tile: icon and value on top, the label under (fits three across at 360px). */
function Tile({ icon, label, value, tint }: { icon: ReactNode; label: string; value: ReactNode; tint: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-card p-3 shadow-soft sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl sm:size-11 sm:rounded-2xl [&>svg]:size-4 sm:[&>svg]:size-5", tint)}>{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-xl leading-none tabular-nums sm:text-2xl">{value}</span>
        <span className="mt-1 line-clamp-2 block text-[11.5px] leading-snug text-muted-foreground sm:text-sm">{label}</span>
      </span>
    </div>
  );
}

function Section({ title, text, icon, children }: { title: string; text: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-card shadow-soft">{icon}</span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Action({ href: to, icon, primary, children }: { href: string; icon: ReactNode; primary?: boolean; children: ReactNode }) {
  return (
    <Link
      href={to}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition",
        primary ? "bg-primary text-primary-foreground shadow-soft hover:opacity-90" : "bg-card shadow-soft ring-1 ring-border hover:bg-muted",
      )}
    >
      {icon} {children}
    </Link>
  );
}

function List({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (!children.length) return <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{empty}</p>;
  return <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">{children}</ul>;
}

function Row({ href: to, title, chips, children }: { href: string; title: string; chips: string[]; children: ReactNode }) {
  return (
    <li>
      <Link href={to} className="flex items-center gap-3 px-4 py-3 transition hover:bg-muted/60">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {chips.map((c) => (
              <span key={c} className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground/80">
                {c}
              </span>
            ))}
            {children}
          </span>
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}
