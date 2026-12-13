import { exercisesFor } from "@/lib/exercises";
import { KINDS, type Kind } from "@/lib/exercises/model";
import { KIND_INFO } from "@/lib/exercises/syntax";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { quizzesFor } from "@/lib/quiz";

import { Markdown } from "./markdown";

/** Markdown with embedded interactive exercises (`::exercise[slug]`) and quizzes (`::quiz[exam-slug]`). */
export async function RichMarkdown({ children, locale, className, drafts }: { children: string; locale: Locale; className?: string; drafts?: boolean }) {
  const [exercises, quizzes] = await Promise.all([exercisesFor(children, { drafts }), quizzesFor(children).catch(() => ({}))]);
  if (Object.keys(exercises).length === 0 && Object.keys(quizzes).length === 0) return <Markdown className={className}>{children}</Markdown>;
  const kindLabels = Object.fromEntries(KINDS.map((k) => [k, KIND_INFO[k][locale]])) as Record<Kind, string>;
  const t = getDict(locale);
  const rendered = Object.fromEntries(
    Object.entries(quizzes).map(([slug, q]) => [
      slug,
      { quiz: q.quiz, stems: Object.fromEntries(Object.entries(q.stems).map(([id, md]) => [id, <Markdown key={id} className="prose-nd" math>{md}</Markdown>])) },
    ]),
  );
  return (
    <Markdown className={className} embeds={{ exercises, labels: t.exercise, kindLabels, locale, quizzes: rendered, quizLabels: t.exams.quiz }}>
      {children}
    </Markdown>
  );
}
