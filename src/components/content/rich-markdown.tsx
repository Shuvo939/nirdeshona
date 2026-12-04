import { exercisesFor } from "@/lib/exercises";
import { KINDS, type Kind } from "@/lib/exercises/model";
import { KIND_INFO } from "@/lib/exercises/syntax";
import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

import { Markdown } from "./markdown";

/** Markdown with embedded interactive exercises (`::exercise[slug]`), loaded in one query. */
export async function RichMarkdown({ children, locale, className, drafts }: { children: string; locale: Locale; className?: string; drafts?: boolean }) {
  const exercises = await exercisesFor(children, { drafts });
  if (Object.keys(exercises).length === 0) return <Markdown className={className}>{children}</Markdown>;
  const kindLabels = Object.fromEntries(KINDS.map((k) => [k, KIND_INFO[k][locale]])) as Record<Kind, string>;
  return (
    <Markdown className={className} embeds={{ exercises, labels: getDict(locale).exercise, kindLabels, locale }}>
      {children}
    </Markdown>
  );
}
