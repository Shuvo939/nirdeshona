import type { Metadata } from "next";
import { GraduationCap, Plus } from "@/components/icons";
import { notFound } from "next/navigation";

import Link from "@/components/ui/link";
import { HeroAction, PageHero } from "@/components/ui/page-hero";
import { formatNumber, isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { myCourses } from "@/lib/studio/courses";
import { requireTeacher } from "@/lib/studio/guard";
import { cn, href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Studio → my courses: each with its lessons, length and learners; open one to edit. */
export default async function StudioCourses({ params }: PageProps<"/[lang]/dashboard/studio/courses">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const base = `/${lang}/dashboard/studio/courses`;
  const user = await requireTeacher(lang, base);
  const t = getDict(lang);
  const C = t.studio.cs;
  const n = (v: number) => formatNumber(v, lang);
  const rows = await myCourses(user.id);

  return (
    <>
      <PageHero
        compact
        title={C.title}
        text={C.text}
        crumbs={[{ label: t.nav.dashboard, href: href(lang, "/dashboard") }, { label: t.studio.title, href: href(lang, "/dashboard/studio") }, { label: C.title }]}
        actions={<HeroAction primary href={`${base}/new`} icon={<Plus className="size-[18px]" />} label={C.new} />}
      />
      <div className="px-4 lg:px-0">
        {rows.length === 0 ? (
          <div className="sheet flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
            <GraduationCap className="size-8 text-muted-foreground" />
            <p className="text-muted-foreground">{C.none}</p>
            <Link href={`${base}/new`} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <Plus className="size-4" /> {C.new}
            </Link>
          </div>
        ) : (
          <ul className="sheet divide-y divide-border overflow-hidden rounded-3xl bg-card shadow-soft">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`${base}/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-muted/50">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted">
                    <GraduationCap className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className={cn("rounded-full px-2 py-0.5 font-semibold", c.status === "published" ? "bg-success-soft text-success" : "bg-muted")}>{C.status[c.status as keyof typeof C.status] ?? c.status}</span>
                      <span>
                        {n(c.lessons)} {C.lessons} · {n(c.minutes)} {C.minutes}
                      </span>
                      <span>
                        {n(c.students)} {C.students} · {n(c.finished)} {C.finished}
                      </span>
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
