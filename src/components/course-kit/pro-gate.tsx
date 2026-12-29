"use client";

import { Lock, Sparkles } from "@/components/icons";
import { useEffect, useState, type ReactNode } from "react";

import { loadProLesson } from "@/app/actions/ict-lesson";
import { useAccount } from "@/components/account/account-provider";
import { useKit } from "@/components/course-kit/kit-context";
import { useCourseMe } from "@/components/course-kit/me";
import Link from "@/components/ui/link";
import type { Locale } from "@/lib/i18n/config";
import { ICT_PRO, proText } from "@/lib/i18n/ict-pro";
import { href } from "@/lib/utils";

/** A Pro lesson: the start is shown to everyone; a Pro learner gets the rest from the server. */
export function ProGate({ lesson, locale, teaser }: { lesson: string; locale: Locale; teaser: ReactNode }) {
  const { me, loading } = useCourseMe();
  const [body, setBody] = useState<ReactNode>(null);
  const [asked, setAsked] = useState(false);
  const pro = me?.tier === "pro";
  useEffect(() => {
    if (!pro || asked) return;
    queueMicrotask(() => setAsked(true));
    loadProLesson(locale, lesson)
      .then((r) => setBody(r))
      .catch(() => setBody(null));
  }, [pro, asked, locale, lesson]);
  const L = ICT_PRO[locale];
  if (body) return <>{body}</>;
  return (
    <>
      {teaser}
      {pro || loading ? (
        <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{L.loading}</p>
      ) : (
        <ProWall locale={locale} title={L.lessonTitle} />
      )}
    </>
  );
}

/** The lock card shown in place of Pro content or a Pro tool. */
export function ProWall({ locale, title, compact }: { locale: Locale; title?: string; compact?: boolean }) {
  const L = ICT_PRO[locale];
  const kit = useKit();
  const { course } = useCourseMe();
  const { user, status } = useAccount();
  const courseHref = href(locale, `/courses/${course?.slug ?? kit.slug}`);
  return (
    <section className={`relative overflow-hidden rounded-3xl bg-foreground text-background ${compact ? "p-4" : "p-6 sm:p-8"}`}>
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-background/10 blur-2xl" aria-hidden />
      <p className="inline-flex items-center gap-1.5 rounded-full bg-background/15 px-2.5 py-1 text-xs font-bold">
        <Lock className="size-3.5" /> {L.badge}
      </p>
      <h2 className="mt-3 font-display text-xl font-bold">{title ?? L.toolTitle}</h2>
      <p className="mt-1 max-w-prose text-[15px] opacity-85">{proText(kit.id, locale)}</p>
      {course?.priceBdt ? (
        <p className="mt-3 flex items-baseline gap-2">
          <b className="text-2xl tabular-nums">৳{course.priceBdt.toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}</b>
          {course.compareBdt && course.compareBdt > course.priceBdt && <s className="text-sm opacity-60">৳{course.compareBdt.toLocaleString(locale === "bn" ? "bn-BD" : "en-US")}</s>}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {user || status === "loading" ? (
          <Link href={href(locale, `/pricing?course=${encodeURIComponent(course?.slug ?? kit.slug)}`)} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-background px-5 text-sm font-semibold text-foreground">
            <Sparkles className="size-4" /> {L.cta}
          </Link>
        ) : (
          <Link href={href(locale, `/login?next=${encodeURIComponent(courseHref)}`)} className="inline-flex h-10 items-center rounded-full bg-background px-5 text-sm font-semibold text-foreground">
            {L.login}
          </Link>
        )}
        <Link href={courseHref} className="inline-flex h-10 items-center rounded-full border border-background/30 px-5 text-sm font-semibold">
          {L.seeCourse}
        </Link>
      </div>
    </section>
  );
}

/** A Pro tool of the course (labs, challenges, playground, tests, tutor): locked for free learners when staff make it Pro. */
export function ToolGate({ tool, locale, children }: { tool: "labs" | "challenges" | "playground" | "tests" | "tutor"; locale: Locale; children: ReactNode }) {
  const { toolLocked } = useCourseMe();
  if (!toolLocked(tool)) return <>{children}</>;
  return <ProWall locale={locale} />;
}
