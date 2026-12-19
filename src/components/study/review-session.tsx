"use client";

import { useRouter } from "next/navigation";

import { PracticeRunner, type PracticeQ } from "@/components/exam/practice-runner";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

/** A revision set: the practice runner, but each answer moves the student's card. */
export function ReviewSession({ questions, locale, t, q, s }: { questions: PracticeQ[]; locale: Locale; t: Dict["exams"]; q: Dict["quiz"]; s: Dict["study"] }) {
  const router = useRouter();
  const hub = `/${locale}/dashboard/review`;
  return (
    <PracticeRunner
      key={questions.map((x) => x.id).join()}
      questions={questions}
      locale={locale}
      t={t}
      q={q}
      checkUrl="/api/study/review"
      labels={{ notSaved: s.sessionNote, backToBuilder: s.backToHub, newSet: s.moreDue }}
      onExit={() => router.push(hub)}
      onNewSet={() => router.refresh()}
    />
  );
}
