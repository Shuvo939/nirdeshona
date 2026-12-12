import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TutorForm } from "@/components/tutors/tutor-form";
import { PageHero } from "@/components/ui/page-hero";
import { requireUser } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { getMyTutor, levelOptions } from "@/lib/tutors";
import { href } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false } };

/** Register as a tutor, or edit your tutor profile. */
export default async function TutorJoinPage({ params }: PageProps<"/[lang]/tutors/join">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const user = await requireUser(lang, href(lang, "/tutors/join"));
  const t = getDict(lang);
  const L = t.tutors;
  const [mine, levels] = await Promise.all([getMyTutor(user.id), levelOptions(lang)]);
  return (
    <>
      <PageHero
        title={mine ? L.edit : L.become}
        text={mine ? L.form.text : L.becomeText}
        crumbs={[{ label: t.nav.home, href: href(lang, "/") }, { label: L.title, href: href(lang, "/tutors") }, { label: mine ? L.edit : L.become }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <TutorForm
          locale={lang}
          L={L}
          levels={levels}
          existing={!!mine}
          initial={{
            headline: mine?.headline ?? "",
            about: mine?.about ?? "",
            subjects: mine?.subjects ?? [],
            levels: mine?.levels ?? [],
            mediums: mine?.mediums ?? ["bangla"],
            modes: mine?.modes ?? ["home"],
            district: mine?.district ?? "",
            areas: mine?.areas ?? "",
            gender: mine?.gender ?? null,
            education: mine?.education ?? "",
            experienceYears: mine?.experienceYears ?? 0,
            feeMin: mine?.feeMin ?? null,
            feeMax: mine?.feeMax ?? null,
            availability: mine?.availability ?? "",
            hasDoc: !!mine?.docKey,
          }}
        />
      </div>
    </>
  );
}
