import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CourseList, EmptyBox } from "@/components/dashboard/parts";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { myCourses, myWishlist } from "@/lib/courses";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

export default async function MyCoursesPage({ params }: PageProps<"/[lang]/dashboard/courses">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, `/${lang}/dashboard/courses`);
  const t = getDict(lang);
  const [courses, wishlist] = await Promise.all([myCourses(user.id).catch(() => []), myWishlist(user.id).catch(() => [])]);
  const going = courses.filter((c) => !c.completedAt);
  const done = courses.filter((c) => c.completedAt);
  const labels = { lessons: t.courses.lessons, continue: t.courses.continue, start: t.courses.start, viewCertificate: t.courses.viewCertificate };
  return (
    <>
      <PageHero title={t.courses.myCourses} text={t.dashboard.pages.coursesText} crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.dashboard.nav.courses }]} />
      <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 pb-6">
        {courses.length === 0 ? (
          <EmptyBox>
            <GraduationCap className="mx-auto mb-2 size-8" />
            {t.courses.noCourses}{" "}
            <Link href={href(lang, "/courses")} className="font-semibold underline">
              {t.courses.browse}
            </Link>
          </EmptyBox>
        ) : (
          <>
            {going.length > 0 && <CourseList items={going} locale={lang} labels={labels} />}
            {done.length > 0 && (
              <section>
                <h2 className="mb-3 text-xl">{t.dashboard.certificates}</h2>
                <CourseList items={done} locale={lang} labels={labels} />
              </section>
            )}
          </>
        )}
        {wishlist.length > 0 && (
          <section>
            <h2 className="mb-3 text-xl">{t.courses.wishlist}</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {wishlist.map((w) => (
                <li key={w.id}>
                  <Link
                    href={href(lang, `/courses/${w.slug}`)}
                    className="flex min-h-16 flex-col justify-center rounded-2xl border border-border bg-card px-4 py-3 shadow-soft hover:border-foreground/30"
                  >
                    <span className="font-semibold leading-snug">{w.title}</span>
                    {w.subtitle && <span className="line-clamp-1 text-sm text-muted-foreground">{w.subtitle}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
