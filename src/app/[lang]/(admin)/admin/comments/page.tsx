import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { CommentModeration } from "@/components/admin/comment-moderation";
import { AdminHeader, btnGhost, Empty, input, Pager } from "@/components/admin/ui";
import { builtinHome } from "@/lib/courses/builtin-home";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { listCommentsAdmin } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { VoiceButton } from "@/components/ui/voice-button";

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
  const { rows, hasNext } = await listCommentsAdmin(status, q, page);
  const base = `/${lang}/admin/comments`;

  return (
    <>
      <AdminHeader title="Comments" text="Moderation hub for article comments and lesson Q&A. Reported comments come first; hiding or restoring settles their reports. Authors' own deletions show as deleted." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <Link key={t} href={qs(base, { status: t, q })} className={cn("rounded-full px-4 py-1.5 text-sm font-medium capitalize", status === t ? "bg-primary text-primary-foreground" : "bg-card")}>
            {t}
          </Link>
        ))}
        <form method="get" className="ml-auto flex gap-2">
          <input type="hidden" name="status" value={status} />
          <input name="q" defaultValue={q} placeholder="Search text" className={cn(input, "w-48")} />
          <VoiceButton />
          <button className={btnGhost}>Search</button>
        </form>
      </div>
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
            where: r.c.lessonId ? "Lesson Q&A" : r.c.courseId ? "Course Q&A" : "Article",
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
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => qs(base, { status, q, page: p })} />
    </>
  );
}
