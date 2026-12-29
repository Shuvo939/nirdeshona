"use client";

import { Lock, Sparkles } from "@/components/icons";
import { useCallback, useEffect, useState, type ReactNode } from "react";

import { loadProPart } from "@/app/actions/course-part";
import { useAccount } from "@/components/account/account-provider";
import { useKit } from "@/components/course-kit/kit-context";
import { useCourseMe } from "@/components/course-kit/me";
import Link from "@/components/ui/link";
import type { ProTool } from "@/lib/courses/access-rules";
import type { Locale } from "@/lib/i18n/config";
import { ICT_PRO, proText } from "@/lib/i18n/ict-pro";
import { href } from "@/lib/utils";

/** A Pro part of the course by its name (parts.tsx): the teaser is shown to everyone; a Pro learner gets the part from the server. */
export function ProGate({ part, locale, teaser, title }: { part: string; locale: Locale; teaser: ReactNode; title?: string }) {
  const kit = useKit().id;
  const { me, loading, failed, refresh } = useCourseMe();
  const { user } = useAccount();
  const [body, setBody] = useState<ReactNode>(null);
  const [state, setState] = useState<"no" | "asked" | "later" | "closed">("no");
  const pro = me?.tier === "pro";
  const ask = useCallback(() => {
    setState("asked");
    loadProPart(locale, kit, part)
      .then((r) => (r === "later" ? setState("later") : r ? setBody(r) : setState("closed")))
      .catch(() => setState("later"));
  }, [locale, kit, part]);
  useEffect(() => {
    if (pro && state === "no") queueMicrotask(ask);
  }, [pro, state, ask]);
  const L = ICT_PRO[locale];
  if (body) return <>{body}</>;
  return (
    <>
      {teaser}
      {(pro && state === "later") || (!me && !loading && failed && user) ? (
        <TryLater locale={locale} onRetry={pro ? ask : () => void refresh()} />
      ) : (pro && state !== "closed") || loading ? (
        <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{part.startsWith("lesson:") ? L.loading : L.loadingTool}</p>
      ) : (
        <ProWall locale={locale} title={title ?? L.lessonTitle} />
      )}
    </>
  );
}

/** It isn't known just now whether this may be opened: not opened, and nobody is told to buy. */
function TryLater({ locale, onRetry }: { locale: Locale; onRetry: () => void }) {
  const L = ICT_PRO[locale];
  return (
    <section role="status" className="rounded-3xl bg-card p-6 text-center shadow-soft">
      <p className="text-[15px]">{L.later}</p>
      <button type="button" onClick={onRetry} className="mt-3 inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
        {L.retry}
      </button>
    </section>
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

/** The browser's half of ToolGate (tool-gate.tsx). `pro`: Pro for free learners, as the page was made; the learner's own answer comes from /me. */
export function ToolDoor({ tool, pro, locale, children }: { tool: ProTool; pro: boolean; locale: Locale; children: ReactNode }) {
  const { course, failed, refresh, toolLocked } = useCourseMe();
  if (course ? !toolLocked(tool) : !pro) return <>{children}</>;
  if (course) return <ProWall locale={locale} />;
  return failed ? <TryLater locale={locale} onRetry={() => void refresh()} /> : <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{ICT_PRO[locale].loadingTool}</p>;
}
