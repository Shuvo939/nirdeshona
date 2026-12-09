import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NotesBrowser } from "@/components/course/notes";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myNotes } from "@/lib/courses";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function NotesPage({ params, searchParams }: PageProps<"/[lang]/dashboard/notes">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/notes`);
  const t = getDict(lang);
  const sp = await searchParams;
  const course = typeof sp.course === "string" ? sp.course : undefined;
  const notes = await myNotes(user.id).catch(() => []);
  return (
    <>
      <PageHero title={t.notes.title} text={t.notes.pageText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.notes }]} />
      <div className="mx-auto max-w-5xl px-4 pb-6">
        <NotesBrowser
          key={course ?? "all"}
          initialCourse={course}
          locale={lang}
          labels={t.notes}
          extra={t.dash.notes}
          initial={notes.map((n) => ({
            id: n.id,
            body: n.body,
            color: n.color,
            pinned: n.pinned,
            createdAt: n.createdAt.toISOString(),
            updatedAt: n.updatedAt.toISOString(),
            lessonId: n.lessonId,
            lessonTitle: n.lessonTitle,
            moduleTitle: n.moduleTitle,
            courseId: n.courseId,
            courseTitle: n.courseTitle,
            courseSlug: n.courseSlug,
          }))}
        />
      </div>
    </>
  );
}
