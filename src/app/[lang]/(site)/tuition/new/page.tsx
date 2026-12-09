import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { TuitionForm } from "@/components/tutors/tuition-form";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { levelOptions } from "@/lib/tutors";
import { getTuitionForEdit } from "@/lib/tutors/tuition";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Post a tuition, or edit one (?edit=<id>). */
export default async function NewTuitionPage({ params, searchParams }: PageProps<"/[lang]/tuition/new">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const editId = typeof sp.edit === "string" && /^[0-9a-f-]{36}$/.test(sp.edit) ? sp.edit : null;
  const user = await requireUser(lang, href(lang, editId ? `/tuition/new?edit=${editId}` : "/tuition/new"));
  const t = getDict(lang);
  const L = t.tuition;
  const [post, levels, [profile]] = await Promise.all([
    editId ? getTuitionForEdit(user.id, editId) : Promise.resolve(null),
    levelOptions(lang),
    db.select({ phone: profiles.phone, levelSlug: profiles.levelSlug, district: profiles.district }).from(profiles).where(eq(profiles.userId, user.id)),
  ]);
  if (editId && !post) notFound();
  return (
    <>
      <PageHero
        title={post ? L.form.titleEdit : L.form.titleNew}
        text={L.postText}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/tuition") }, { label: post ? L.form.titleEdit : L.form.titleNew }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <TuitionForm
          id={post?.id ?? null}
          locale={lang}
          L={L}
          medL={t.tutors.mediums}
          levels={levels}
          initial={{
            levelSlug: post?.levelSlug ?? profile?.levelSlug ?? "",
            subjects: post?.subjects ?? [],
            medium: post?.medium ?? "bangla",
            mode: post?.mode ?? "home",
            district: post?.district ?? "",
            area: post?.area ?? "",
            students: post?.students ?? 1,
            studentGender: post?.studentGender ?? null,
            tutorGender: post?.tutorGender ?? "any",
            salary: post?.salary ?? null,
            daysPerWeek: post?.daysPerWeek ?? 3,
            time: post?.time ?? "",
            requirements: post?.requirements ?? "",
            phone: post?.phone ?? profile?.phone ?? "",
          }}
        />
      </div>
    </>
  );
}
