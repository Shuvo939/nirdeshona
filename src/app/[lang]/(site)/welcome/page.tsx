import type { Metadata } from "next";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";

import { OnboardingForm } from "@/components/account/onboarding-form";
import { PageHero } from "@/components/ui/page-hero";
import { safeNextPath } from "@/lib/auth/cookies";
import { requireUser } from "@/lib/auth/session";
import { getReadingTopics } from "@/lib/content/queries";
import { db } from "@/lib/db";
import { levels, profiles, subjects } from "@/lib/db/schema";
import { isLocale, pick } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

export const metadata: Metadata = { robots: { index: false } };

/** First-run questions (who → class/group → interests); also the target after sign-up and Google. */
export default async function WelcomePage({ params, searchParams }: PageProps<"/[lang]/welcome">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const sp = await searchParams;
  const next = safeNextPath(sp.next, `/${lang}`);
  const user = await requireUser(lang, `/${lang}/welcome`);
  if (user.needsCode) redirect(`/${lang}/verify-login?next=${encodeURIComponent(`/${lang}/welcome?next=${encodeURIComponent(next)}`)}`);
  const [[profile], lvls, sections] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)),
    db.select({ id: levels.id, slug: levels.slug, nameBn: levels.nameBn, nameEn: levels.nameEn }).from(levels).where(and(isNull(levels.parentId), eq(levels.hidden, false))).orderBy(asc(levels.sort)),
    getReadingTopics(),
  ]);
  // Already answered (or skipped): straight on, unless they came here on purpose to edit.
  if (profile?.onboardedAt && sp.edit === undefined) redirect(next);
  const t = getDict(lang);
  // Each level's subjects, for the "focus on" step (the form filters them by group).
  const subjectRows = lvls.length
    ? await db
        .select({ levelId: subjects.levelId, slug: subjects.slug, nameBn: subjects.nameBn, nameEn: subjects.nameEn })
        .from(subjects)
        .where(and(inArray(subjects.levelId, lvls.map((l) => l.id)), eq(subjects.hidden, false)))
        .orderBy(asc(subjects.sort))
        .catch(() => [])
    : [];
  const bySlug: Record<string, { value: string; label: string }[]> = {};
  for (const l of lvls) bySlug[l.slug] = subjectRows.filter((x) => x.levelId === l.id).map((x) => ({ value: x.slug, label: pick(x, "name", lang) }));
  return (
    <>
      <PageHero title={t.onboarding.title2} text={t.onboarding.text2} />
      <div className="mx-auto max-w-2xl px-4 pb-4 pt-6 sm:py-10">
        <OnboardingForm
          locale={lang}
          t={t.onboarding}
          next={next}
          only={profile?.onboardedAt && (sp.only === "class" || (sp.only === "subjects" && profile.levelSlug)) ? sp.only : null}
          levels={lvls.map((l) => ({ value: l.slug, label: lang === "bn" ? l.nameBn : l.nameEn }))}
          subjects={bySlug}
          interests={[
            ...sections.filter((s) => s.kind === "knowledge").map((s) => ({ value: s.slug, label: pick(s, "name", lang) })),
            { value: "exams", label: t.onboarding.exams },
            { value: "courses", label: t.onboarding.courses },
          ]}
          initial={{
            accountType: (profile?.accountType as "general" | "student" | "teacher" | null) ?? null,
            levelSlug: profile?.levelSlug ?? null,
            groupSlug: (profile?.groupSlug as "science" | "commerce" | "humanities" | null) ?? null,
            interests: profile?.interests ?? [],
            subjectSlugs: profile?.subjectSlugs ?? [],
            goal: (profile?.goal as "board" | "admission" | "job" | "skills" | "explore" | "teach" | null) ?? null,
            targetExamAt: profile?.targetExamAt ?? null,
            dailyMinutes: profile?.dailyMinutes ?? null,
            studyTime: (profile?.studyTime as "morning" | "noon" | "evening" | "night" | null) ?? null,
          }}
        />
      </div>
    </>
  );
}
