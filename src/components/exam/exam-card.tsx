import { ArrowUpRight, CalendarClock, Clock, ListChecks, MinusCircle, Radio, Users } from "lucide-react";
import Link from "@/components/ui/link";

import { LangBadge } from "@/components/content/article-card";
import type { listOpenExams } from "@/lib/content/queries";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";

export type ExamListItem = Awaited<ReturnType<typeof listOpenExams>>[number];

export function ExamCard({ item, locale, headingLevel = "h3" }: { item: ExamListItem; locale: Locale; headingLevel?: "h2" | "h3" }) {
  const t = getDict(locale);
  const { exam, questionCount, levelBn, levelEn, subjectBn, subjectEn } = item;
  const bn = locale === "bn";
  const meta = [bn ? levelBn : levelEn, bn ? subjectBn : subjectEn].filter(Boolean).join(" · ");
  const H = headingLevel;
  return (
    <Link
      href={href(locale, `/exams/${exam.slug}`)}
      className="group flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-float"
    >
      <div className="flex items-center gap-2">
        {exam.mode === "live" ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-semibold text-danger">
            <Radio className="size-3 animate-pulse" /> {t.exams.live}
          </span>
        ) : (
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-semibold text-primary">{t.exams.practice}</span>
        )}
        {exam.locale !== locale && <LangBadge locale={exam.locale} className="shrink-0 py-px" />}
        {meta && <span className="truncate text-xs text-muted-foreground">{meta}</span>}
        <ArrowUpRight className="ml-auto size-4 shrink-0 text-primary opacity-0 transition group-hover:opacity-100" />
      </div>
      <H lang={exam.locale} className="text-lg font-semibold leading-snug transition group-hover:text-primary">{exam.title}</H>
      {exam.description && <p lang={exam.locale} className="line-clamp-2 text-[0.95rem] text-muted-foreground">{exam.description}</p>}
      <p className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Clock className="size-4" /> {formatNumber(exam.durationMinutes, locale)} {t.exams.minutes}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ListChecks className="size-4" /> {formatNumber(questionCount, locale)} {t.exams.questions}
        </span>
        {item.attempts > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" /> {formatNumber(item.attempts, locale)}
          </span>
        )}
        {item.negative && (
          <span className="inline-flex items-center gap-1 text-danger" title={t.exams.negativeMarking}>
            <MinusCircle className="size-4" /> {t.exams.negativeMarking}
          </span>
        )}
        {exam.mode === "live" && exam.startsAt && (
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-4" /> {formatDate(exam.startsAt, locale, true)}
          </span>
        )}
      </p>
    </Link>
  );
}
