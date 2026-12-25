import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listCoursesAdmin } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { VoiceButton } from "@/components/ui/voice-button";

export const metadata = { title: "Courses" };

export default async function CoursesAdmin({ params, searchParams }: PageProps<"/[lang]/admin/courses">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const q = sp(s, "q");
  const page = pageOf(s);
  const { rows, hasNext } = await listCoursesAdmin(q, page);
  const base = `/${lang}/admin/courses`;
  return (
    <>
      <AdminHeader title="Courses" text="Course → modules → lessons (reading, video, PDF, quiz). Certificates are issued automatically." action={<Link className={btnPrimary} href={`${base}/new`}>+ New course</Link>} />
      {sp(s, "archived") && <p className="mb-4 rounded-xl bg-warning-soft p-3 text-sm text-warning">Students are enrolled in that course, so it was archived instead of deleted.</p>}
      <form method="get" className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search" className={input} />
        <VoiceButton />
        <button className={btnGhost}>Search</button>
      </form>
      {rows.length === 0 ? (
        <Empty>No courses yet.</Empty>
      ) : (
        <Table head={["Course", "Status", "Lessons", "Students", "Finished", "Updated"]}>
          {rows.map(({ course, lessons, students, finished }) => (
            <tr key={course.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${course.id}`} className="font-semibold hover:text-primary">
                  {course.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  /{course.slug} · {course.difficulty}
                  {course.featured ? " · featured" : ""}
                  {course.builtin ? " · built in" : ""}
                  {course.access !== "free" ? ` · ${course.access}` : ""}
                </p>
              </td>
              <td className="px-4 py-3"><Badge value={course.status} /></td>
              <td className="px-4 py-3 tabular-nums">{lessons}</td>
              <td className="px-4 py-3 tabular-nums">{students}</td>
              <td className="px-4 py-3 tabular-nums">{finished}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(course.updatedAt, "en")}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { q, page: p })} />
    </>
  );
}
