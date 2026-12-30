"use client";

import { Lock, Sparkles } from "@/components/icons";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";

import { loadProPart } from "@/app/actions/course-part";
import { enrollCourse } from "@/app/actions/courses";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { useKit } from "@/components/course-kit/kit-context";
import { useCourseMe } from "@/components/course-kit/me";
import Link from "@/components/ui/link";
import type { Lock as Why } from "@/lib/course-kit/access";
import type { ProTool } from "@/lib/courses/access-rules";
import type { Locale } from "@/lib/i18n/config";
import { ICT_PRO, proText } from "@/lib/i18n/ict-pro";
import { cn, href } from "@/lib/utils";

/** A part of the course that isn't in the page itself, by its name (parts.tsx): the teaser is shown to everyone; whoever may have the part (`why`: enrolled, or Pro too) gets it from the server. */
export function ProGate({ part, why, locale, teaser, title }: { part: string; why: Why; locale: Locale; teaser: ReactNode; title?: string }) {
  const kit = useKit().id;
  const { me, loading, failed, refresh } = useCourseMe();
  const { user, status } = useAccount();
  const [body, setBody] = useState<ReactNode>(null);
  const [state, setState] = useState<"no" | "asked" | "later" | "closed">("no");
  const may = !!me?.enrolled && (why === "enrol" || me.tier === "pro");
  const ask = useCallback(() => {
    setState("asked");
    loadProPart(locale, kit, part)
      .then((r) => (r === "later" ? setState("later") : r ? setBody(r) : setState("closed")))
      .catch(() => setState("later"));
  }, [locale, kit, part]);
  useEffect(() => {
    if (may && state === "no") queueMicrotask(ask);
  }, [may, state, ask]);
  const L = ICT_PRO[locale];
  if (body)
    return (
      <PartGuard fallback={<TryLater locale={locale} onRetry={() => (setBody(null), ask())} />}>{body}</PartGuard>
    );
  return (
    <>
      {teaser}
      {(may && state === "later") || (!me && !loading && failed && user) ? (
        <TryLater locale={locale} onRetry={may ? ask : () => void refresh()} />
      ) : (may && state !== "closed") || loading || (user && !me) ? (
        <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{part.startsWith("lesson:") ? L.loading : L.loadingTool}</p>
      ) : !me?.enrolled && (why === "enrol" || me?.tier === "pro") ? (
        <EnrolWall locale={locale} title={part.startsWith("lesson:") ? L.enrol.lesson : L.enrol.tool} busy={status === "loading"} />
      ) : (
        <ProWall locale={locale} title={title ?? L.lessonTitle} />
      )}
    </>
  );
}

/** A part that breaks while it is drawn (it streams in after the page) says "try again" instead of taking the page with it. */
class PartGuard extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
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

/** The way in: one tap for whoever is signed in; it opens where they are. */
export function EnrolButton({ locale, className }: { locale: Locale; className?: string }) {
  const L = ICT_PRO[locale].enrol;
  const { course, loading, refresh } = useCourseMe();
  const { user, status } = useAccount();
  const [state, setState] = useState<"no" | "busy" | "failed">("no");
  const enrol = async () => {
    if (!user) return openLogin();
    if (!course) return void refresh();
    setState("busy");
    const r = await enrollCourse(course.id).catch(() => ({ error: "net", ok: false }));
    if (r.error === "unauthorized") openLogin();
    if (r.ok) await refresh();
    setState(r.ok || r.error === "unauthorized" ? "no" : "failed");
  };
  return (
    <>
      <button type="button" data-enrol disabled={state === "busy" || status === "loading" || (!course && loading)} onClick={() => void enrol()} className={cn("inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition active:scale-95 disabled:opacity-60", className ?? "bg-background text-foreground")}>
        {state === "busy" ? L.busy : user ? L.cta : L.login}
      </button>
      {state === "failed" && <p role="alert" className="w-full text-sm">{L.failed}</p>}
    </>
  );
}

/** Shown in place of what opens by enrolling. */
export function EnrolWall({ locale, title, busy }: { locale: Locale; title: string; /** Who is looking isn't known yet. */ busy?: boolean }) {
  const L = ICT_PRO[locale];
  const kit = useKit();
  const { course } = useCourseMe();
  return (
    <section data-enrol-wall className="relative overflow-hidden rounded-3xl bg-foreground p-6 text-background sm:p-8">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-background/15 px-2.5 py-1 text-xs font-bold">
        <Lock className="size-3.5" /> {L.enrol.badge}
      </p>
      <h2 className="mt-3 font-display text-xl font-bold">{title}</h2>
      <p className="mt-1 max-w-prose text-[15px] opacity-85">
        {L.enrol.text} {course && (course.access === "free" ? L.enrol.free : L.enrol.paid)}
      </p>
      <div className={cn("mt-4 flex flex-wrap gap-2 transition-opacity", busy && "opacity-0")}>
        <EnrolButton locale={locale} />
        <Link href={href(locale, `/courses/${course?.slug ?? kit.slug}`)} className="inline-flex h-11 items-center rounded-full border border-background/30 px-5 text-sm font-semibold">
          {L.seeCourse}
        </Link>
      </div>
    </section>
  );
}

/** At the end of a demo lesson, for whoever isn't in the course yet. */
export function DemoEnd({ locale }: { locale: Locale }) {
  const L = ICT_PRO[locale].enrol;
  const { enrolled } = useCourseMe();
  if (enrolled !== false) return null;
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-3xl bg-foreground p-5 text-background">
      <div className="mr-auto min-w-0">
        <p className="text-lg font-bold">{L.demoTitle}</p>
        <p className="text-sm opacity-85">{L.demoText}</p>
      </div>
      <EnrolButton locale={locale} />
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

/** The browser's half of ToolGate (tool-gate.tsx). `why`: what those outside need, as the page was made; the learner's own answer comes from /me. */
export function ToolDoor({ tool, why, locale, children }: { tool: ProTool; why: Why | null; locale: Locale; children: ReactNode }) {
  const { me, course, failed, loading, refresh, toolLocked } = useCourseMe();
  const { user } = useAccount();
  if (course ? !toolLocked(tool) : !why) return <>{children}</>;
  if (course && !(loading && user && !me)) return !me?.enrolled && (why === "enrol" || me?.tier === "pro") ? <EnrolWall locale={locale} title={ICT_PRO[locale].enrol.tool} /> : <ProWall locale={locale} />;
  return failed ? <TryLater locale={locale} onRetry={() => void refresh()} /> : <p className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{ICT_PRO[locale].loadingTool}</p>;
}
