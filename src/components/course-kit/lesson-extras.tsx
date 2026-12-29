"use client";

import { Loader2, MessageCircleQuestion, NotebookPen } from "@/components/icons";
import { useEffect, useState } from "react";

import { enrollCourse, myLessonNotes } from "@/app/actions/courses";
import { useAccount } from "@/components/account/account-provider";
import { CommentThread } from "@/components/community/comment-thread";
import { LessonNotes, type NoteItem } from "@/components/course/notes";
import Link from "@/components/ui/link";
import type { Dict } from "@/lib/i18n/dict";
import type { Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { useCourseMe } from "./me";

export const QA_EVENT = "nd:ict-qa";

/** Scroll to the lesson's Q&A (no #hash in the address) and open its tab (or the notes tab). */
export function openLessonQa(tab: "qa" | "notes" = "qa") {
  window.dispatchEvent(new CustomEvent(QA_EVENT, { detail: { tab } }));
  document.getElementById("lesson-qa")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

type Labels = { qa: string; notes: string; enrollForNotes: string; enroll: string; enrolling: string };

/** Under the lesson, as on course sites: questions and answers about this lesson, and the learner's own notes. */
export function LessonExtras({ lessonId, courseId, self, locale, labels, community, notes }: { lessonId: string; courseId: string; self: string; locale: Locale; labels: Labels; community: Dict["community"]; notes: Dict["notes"] }) {
  const [tab, setTab] = useState<"qa" | "notes">("qa");
  const { me, refresh } = useCourseMe();
  const { user, status } = useAccount();
  const [mine, setMine] = useState<NoteItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const enrolled = !!me?.enrolled;
  useEffect(() => {
    if (tab !== "notes" || !enrolled || mine) return;
    myLessonNotes(lessonId).then((r) => setMine("notes" in r ? (r.notes as NoteItem[]) : []));
  }, [tab, enrolled, mine, lessonId]);
  // The Q&A buttons in the player's bars open this tab.
  useEffect(() => {
    const on = (e: Event) => setTab((e as CustomEvent<{ tab?: "qa" | "notes" }>).detail?.tab === "notes" ? "notes" : "qa");
    window.addEventListener(QA_EVENT, on);
    return () => window.removeEventListener(QA_EVENT, on);
  }, []);
  const login = `/${locale}/login?next=${encodeURIComponent(self)}`;
  return (
    <section id="lesson-qa" className="not-prose scroll-mt-20 overflow-hidden rounded-3xl bg-card shadow-soft">
      <div role="tablist" className="flex border-b border-border">
        {(
          [
            ["qa", MessageCircleQuestion, labels.qa],
            ["notes", NotebookPen, labels.notes],
          ] as const
        ).map(([k, I, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("inline-flex h-12 flex-1 items-center justify-center gap-2 border-b-2 text-sm font-semibold transition", tab === k ? "border-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            <I className="size-4" /> {l}
          </button>
        ))}
      </div>
      <div className="p-4 sm:p-5">
        {tab === "qa" ? (
          <CommentThread target={{ kind: "lesson", id: lessonId }} locale={locale} loginHref={login} signupHref={`/${locale}/signup`} postAuthorId={null} labels={community} title={community.qaTitle} placeholder={community.qaPlaceholder} empty={community.qaEmpty} />
        ) : status === "loading" || (user && !me) ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        ) : !user ? (
          <Link href={login} className="text-sm font-semibold underline">{labels.enrollForNotes}</Link>
        ) : !enrolled ? (
          <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-muted-foreground">{labels.enrollForNotes}</p>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await enrollCourse(courseId).catch(() => null);
                await refresh();
                setBusy(false);
              }}
              className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-60"
            >
              {busy ? labels.enrolling : labels.enroll}
            </button>
          </div>
        ) : mine ? (
          <LessonNotes lessonId={lessonId} initial={mine} labels={notes} locale={locale} allHref={`/${locale}/dashboard/notes?course=${courseId}`} />
        ) : (
          <p className="text-sm text-muted-foreground">…</p>
        )}
      </div>
    </section>
  );
}
