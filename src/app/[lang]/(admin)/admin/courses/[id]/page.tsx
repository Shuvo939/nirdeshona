import { ChartNoAxesColumn, ExternalLink, Star } from "@/components/icons";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CourseReviewToggle } from "@/components/admin/forms/course-review-toggle";
import { CourseForm } from "@/components/admin/forms/course-form";
import { CurriculumEditor } from "@/components/admin/forms/course-curriculum";
import { NewsManager } from "@/components/course/news-manager";
import { AdminHeader, Badge, btnGhost, Card } from "@/components/admin/ui";
import { repoSeen } from "@/lib/admin/repo";
import { courseGrantsAdmin, curriculum, getCourseAdmin } from "@/lib/admin/queries";
import { CourseGrants } from "@/components/admin/forms/course-grants";
import { roleAtLeast } from "@/lib/auth/session";
import { canEditCourse } from "@/lib/auth/ownership";
import { ProSplit } from "@/components/admin/forms/pro-split";
import { requireRole } from "@/lib/auth/session";
import { courseAnalytics } from "@/lib/courses";
import { courseNewsFresh } from "@/lib/courses/news";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Edit course" };

export default async function EditCourse({ params }: PageProps<"/[lang]/admin/courses/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireRole(lang, "teacher");
  if (!(await canEditCourse(user, id))) notFound();
  const [data, levels] = await Promise.all([/^[0-9a-f-]{36}$/.test(id) ? getCourseAdmin(id) : null, curriculum()]);
  if (!data) notFound();
  const { course, modules, students, finished, reviews } = data;
  const isAdmin = roleAtLeast(user.role, "admin");
  const [stats, news, grants] = await Promise.all([courseAnalytics(course.id, course.passPercent), courseNewsFresh(course.id), isAdmin ? courseGrantsAdmin(course.id) : Promise.resolve([])]);
  const repo = course.builtin && isAdmin ? await repoSeen() : undefined;
  const rate = (x: number) => (stats.enrolled ? Math.round((x / stats.enrolled) * 100) : 0);
  const base = `/${lang}/admin/courses`;
  return (
    <div className="flex flex-col gap-4 sm:gap-5 [&>[data-admin-header]]:mb-0 [&>[data-area-nav]]:mb-0">
      <AdminHeader
        title={course.title}
        text={`${students} students · ${finished} finished`}
        action={
          <span className="flex items-center gap-2">
            <Badge value={course.status} />
            {course.builtin && (
              <Link href={`/${lang}/admin/courses/learning?course=${course.builtin}`} className={btnGhost}>
                <ChartNoAxesColumn className="size-4" /> Usage
              </Link>
            )}
            <Link href={`/${course.locale}/courses/${course.slug}`} className={btnGhost} target="_blank">
              <ExternalLink className="size-4" /> View
            </Link>
          </span>
        }
      />
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-bold text-brand-deep">Learners</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Enrolled", stats.enrolled, null],
            ["Started", stats.started, rate(stats.started)],
            ["Finished", stats.finished, rate(stats.finished)],
            ["Active in 7 days", stats.active7, rate(stats.active7)],
          ].map(([k, v, r]) => (
            <div key={k as string} className="rounded-2xl bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{k}</p>
              <p className="text-2xl font-bold tabular-nums text-brand-deep">
                {v}
                {r !== null && <span className="ml-1 text-sm font-semibold text-muted-foreground">{r}%</span>}
              </p>
            </div>
          ))}
        </div>
        {stats.enrolled > 0 && (
          <div>
            <p className="mb-2 text-sm font-semibold">Where learners stop (share of enrolled who completed each lesson)</p>
            <ol className="flex flex-col gap-1.5 text-sm">
              {stats.lessons.map((l, i) => (
                <li key={l.id} className="grid grid-cols-[2rem_minmax(0,1fr)_7rem_3rem] items-center gap-2">
                  <span className="text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="truncate">
                    {l.title}
                    {l.quiz && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        · quiz: {l.quiz.attempts} tries, avg {l.quiz.avg ?? "—"}%, {l.quiz.attempts ? Math.round((l.quiz.passed / l.quiz.attempts) * 100) : 0}% pass
                      </span>
                    )}
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${rate(l.done)}%` }} />
                  </span>
                  <span className="text-right text-xs tabular-nums">{rate(l.done)}%</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </Card>
      <NewsManager courseId={course.id} initial={news} locale="en" />
      {course.builtin ? (
        <Card className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-deep">Curriculum</h2>
            <p className="text-sm text-muted-foreground">Built in: chapters and lessons follow the code on every deploy. Open a lesson to make it a free preview or Pro, or to give it a video.</p>
          </div>
          <ProSplit courseId={course.id} access={course.access} chapters={modules.map((m) => m.lessons.map((l) => l.id))} />
          {modules.map((m) => (
            <div key={m.id}>
              <p className="mb-1 text-sm font-semibold">{m.title}</p>
              <ul className="flex flex-col gap-1">
                {m.lessons.map((l) => (
                  <li key={l.id}>
                    <Link href={`${base}/${course.id}/lessons/${l.id}`} className="flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm hover:bg-muted">
                      <span className="min-w-0 flex-1 truncate">{l.title}</span>
                      {l.preview && <Badge value="preview">preview</Badge>}
                      {l.pro && <Badge value="pro">Pro</Badge>}
                      {l.videoUrl && <Badge value="video">video</Badge>}
                      <span className="text-xs tabular-nums text-muted-foreground">{l.done} done</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>
      ) : (
        <CurriculumEditor courseId={course.id} modules={modules} lessonBase={`${base}/${course.id}/lessons`} />
      )}
      {isAdmin && <CourseGrants courseId={course.id} grants={grants} />}
      <CourseForm course={course} levels={levels} base={base} repo={repo} />
      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-brand-deep">Reviews ({reviews.length})</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reviews yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {reviews.map(({ review, name }) => (
              <li key={review.userId} className="flex items-start gap-3 py-3 text-sm">
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                  <Star className="size-4 fill-accent text-accent" /> {review.rating}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {name} <span className="text-xs font-normal text-muted-foreground">· {formatDate(review.updatedAt, "en")}</span>
                  </p>
                  {review.body && <p className={review.hidden ? "text-muted-foreground line-through" : ""}>{review.body}</p>}
                </div>
                <CourseReviewToggle courseId={course.id} userId={review.userId} hidden={review.hidden} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
