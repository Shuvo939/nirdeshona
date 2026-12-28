import { notFound } from "next/navigation";

import { CommentModeration } from "@/components/admin/comment-moderation";
import { FilterBar } from "@/components/admin/filter-bar";
import { FilterSearch } from "@/components/admin/filter-fields";
import { AdminTabs, AdminHeader, Empty, Pager } from "@/components/admin/ui";
import { builtinHome } from "@/lib/courses/builtin-home";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listCommentsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Comments" };

const TABS = ["reported", "visible", "hidden", "deleted", "all"];

export default async function CommentsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/comments">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const status = sp(s, "status") ?? "visible";
  const q = sp(s, "q");
  const page = pageOf(s);
  const { rows, pages } = await listCommentsAdmin(status, q, page);
  const base = `/${lang}/admin/comments`;

  return (
    <>
      <AdminHeader title="Comments" text="Comments on blog posts and lessons, reported ones first. Hiding or restoring one settles its reports." tabs={<AdminTabs label="Comments" items={TABS.map((t) => ({ href: qs(base, { status: t, q }), label: t[0].toUpperCase() + t.slice(1), active: status === t }))} />} />
      <FilterBar keep={["status"]}>
        <input type="hidden" name="status" value={status} />
        <FilterSearch value={q} placeholder="Search in comments" />
      </FilterBar>
      {rows.length === 0 ? (
        <Empty>No comments here.</Empty>
      ) : (
        <CommentModeration
          rows={rows.map((r) => ({
            id: r.c.id,
            body: r.c.body,
            status: r.c.status,
            createdAt: r.c.createdAt.toISOString(),
            author: r.author,
            email: r.email,
            title: r.title ?? "—",
            where: r.c.lessonId ? "Lesson Q&A" : r.c.courseId ? "Course Q&A" : "Blog post",
            reports: r.reports,
            reasons: r.reasons ?? [],
            url: r.c.lessonId
              ? `/${lang}/courses/${r.courseSlug}/learn/${r.c.lessonId}#comment-${r.c.id}`
              : r.c.courseId
              ? `/${lang}${builtinHome(r.builtin) ?? `/courses/${r.courseSlug}`}#comment-${r.c.id}`
              : `/${lang}/${r.section}/${r.category ?? "general"}/${r.slug}#comment-${r.c.id}`,
          }))}
        />
      )}
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { status, q, page: p })} />
    </>
  );
}
