"use client";

import { useRouter } from "next/navigation";

import type { ThreadLabels } from "@/components/community/comment-thread";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { lessonPathOf } from "@/lib/ict/lesson-path";

import { CoursePanels, type PanelCourse } from "./panels";

/** The popups on an ordinary course's pages (HSC ICT has its own wrapper with its live progress). */
export function PlayerPanels({ course, builtin, locale, community, notes, hashScope = true, newsHash }: { course: PanelCourse; builtin?: string | null; locale: Locale; community: ThreadLabels; notes: Dict["notes"]; hashScope?: boolean; newsHash?: boolean }) {
  const router = useRouter();
  const home = `/${locale}/courses/${course.slug}`;
  return (
    <CoursePanels
      course={course}
      locale={locale}
      community={community}
      notes={notes}
      homeHref={home}
      lessonHref={(l) => (builtin === "ict" ? `/${locale}${lessonPathOf(l.key)}` : `${home}/learn/${l.id}`)}
      onEnrolled={() => router.refresh()}
      hashScope={hashScope}
      newsHash={newsHash}
    />
  );
}
