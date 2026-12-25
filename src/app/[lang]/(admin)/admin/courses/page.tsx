import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, input, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listCoursesAdmin } from "@/lib/admin/queries";
import { requireStaff } from "@/lib/auth/session";
import { site as siteConfig } from "@/config/site";
import { namesIct } from "@/lib/ict/find";
import { ictCourseCounts } from "@/lib/ict/progress";
import { totals as ictTotals } from "@/lib/ict/content";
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
  // HSC ICT is built into the site (lessons in code), so it is pinned above the database courses.
  const showIct = page === 1 && (!q || namesIct(q));
  const [{ rows, hasNext }, ict] = await Promise.all([listCoursesAdmin(q, page), showIct ? ictCourseCounts().catch(() => null) : Promise.resolve(null)]);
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
      {rows.length === 0 && !showIct ? (
        <Empty>No courses yet.</Empty>
      ) : (
        <Table head={["Course", "Status", "Lessons", "Students", "Finished", "Updated"]}>
          {showIct && (
            <tr className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`/${lang}/admin/ict`} className="font-semibold hover:text-primary">
                  HSC ICT (এইচএসসি আইসিটি)
                </Link>
                <p className="text-xs text-muted-foreground">
                  /ict · built in: {ictTotals.chapters} chapters, labs, playground, challenges ·{" "}
                  <a href={`${siteConfig.url}/${lang}/ict`} target="_blank" rel="noreferrer" className="underline hover:text-primary">
                    view on site ↗
                  </a>
                </p>
              </td>
              <td className="px-4 py-3"><Badge value="published" /></td>
              <td className="px-4 py-3 tabular-nums">{ictTotals.lessons}</td>
              <td className="px-4 py-3 tabular-nums">{ict?.students ?? "—"}</td>
              <td className="px-4 py-3 tabular-nums">{ict?.finished ?? "—"}</td>
              <td className="whitespace-nowrap px-4 py-3">—</td>
            </tr>
          )}
          {rows.map(({ course, lessons, students, finished }) => (
            <tr key={course.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${course.id}`} className="font-semibold hover:text-primary">
                  {course.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  /{course.slug} · {course.difficulty}
                  {course.featured ? " · featured" : ""}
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
