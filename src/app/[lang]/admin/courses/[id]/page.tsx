import { ExternalLink, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CourseReviewToggle } from "@/components/admin/forms/course-review-toggle";
import { CourseForm } from "@/components/admin/forms/course-form";
import { CurriculumEditor } from "@/components/admin/forms/course-curriculum";
import { AdminHeader, Badge, btnGhost, Card } from "@/components/admin/ui";
import { curriculum, getCourseAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export default async function EditCourse({ params }: PageProps<"/[lang]/admin/courses/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const [data, levels] = await Promise.all([/^[0-9a-f-]{36}$/.test(id) ? getCourseAdmin(id) : null, curriculum()]);
  if (!data) notFound();
  const { course, modules, students, finished, reviews } = data;
  const base = `/${lang}/admin/courses`;
  return (
    <div className="flex flex-col gap-6">
      <AdminHeader
        title={course.title}
        text={`${students} students · ${finished} finished`}
        action={
          <span className="flex items-center gap-2">
            <Badge value={course.status} />
            <Link href={`/${course.locale}/courses/${course.slug}`} className={btnGhost} target="_blank">
              <ExternalLink className="size-4" /> View
            </Link>
          </span>
        }
      />
      <CurriculumEditor courseId={course.id} modules={modules} lessonBase={`${base}/${course.id}/lessons`} />
      <CourseForm course={course} levels={levels} base={base} />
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
