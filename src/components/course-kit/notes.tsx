"use client";

import { useMemo } from "react";

import { Lightbulb, Loader2 } from "@/components/icons";
import { useAccount } from "@/components/account/account-provider";
import { PdfButton, PdfShell } from "@/components/pdf/pdf";
import Link from "@/components/ui/link";
import { NOTES } from "@/lib/i18n/course-notes";
import type { Locale } from "@/lib/i18n/config";
import { notesOf, type NoteLesson } from "@/lib/course-kit/notes";
import { href } from "@/lib/utils";

import { M } from "./maths-text";
import { useCourseMe } from "./me";
import { EnrolWall } from "./pro-gate";
import { useStudySheetState } from "./tools/shared";

/** A chapter's notes: the same lines on the screen and on the A4 page (lib/course-kit/notes.ts). */
export function NotesView({ chapter, title, course, locale }: { chapter: number; title: string; course: string; locale: Locale }) {
  const t = NOTES[locale];
  const { status, user } = useAccount();
  const { me, loading, failed: unknown } = useCourseMe();
  const { sheet, failed } = useStudySheetState();
  const notes = useMemo(() => (sheet ? notesOf(sheet, chapter) : null), [sheet, chapter]);
  // Nobody is told to enrol before it is known who they are.
  const asking = status === "loading" || loading || (!!user && !me && !unknown);
  if (!asking && user && !me) return <p role="alert" className="rounded-3xl bg-card p-5 text-[15px] shadow-soft">{t.failed}</p>;
  if (!asking && !me?.enrolled) return <EnrolWall locale={locale} title={t.enrol} />;
  if (failed) return <p role="alert" className="rounded-3xl bg-card p-5 text-[15px] shadow-soft">{t.failed}</p>;
  if (asking || !notes)
    return (
      <p role="status" className="flex justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
        <span className="sr-only">{t.loading}</span>
      </p>
    );
  if (!notes.lessons.length) return <p className="rounded-3xl bg-card p-5 text-[15px] shadow-soft">{t.none}</p>;
  return (
    <>
      <PdfButton filename={`${title} - ${t.title}`} label={t.pdf} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition active:scale-95 disabled:opacity-60">
        <PdfShell kind={t.title} footer={<><span>{course}</span><span>nirdeshona.com</span></>}>
          <h1>{title}</h1>
          <div className="pdf-onepage" style={{ fontSize: `${notes.pt}pt` }}>
            {notes.lessons.map((l) => (
              <section key={l.k}>
                <h2><M>{l.title}</M></h2>
                <Lines l={l} remember={t.remember} />
              </section>
            ))}
          </div>
        </PdfShell>
      </PdfButton>
      <div className="mt-4 gap-4 lg:columns-2">
        {notes.lessons.map((l) => (
          <section key={l.k} className="mb-4 break-inside-avoid rounded-3xl bg-card p-4 shadow-soft">
            <h2 className="font-bold leading-snug">
              <Link href={href(locale, l.path)} className="hover:underline"><M>{l.title}</M></Link>
            </h2>
            <Lines l={l} remember={t.remember} />
          </section>
        ))}
      </div>
    </>
  );
}

function Lines({ l, remember }: { l: NoteLesson; remember: string }) {
  return (
    <div className="note-lines">
      {l.formulas.map((f, i) => (
        <div key={i} className="note-formula">
          {f.title && <span>{f.title}</span>}
          {f.items.map((x) => <p key={x}><M>{x}</M></p>)}
        </div>
      ))}
      {l.terms.map((x) => (
        <p key={x.t}><b>{x.t}</b>{x.e && x.e !== x.t ? ` (${x.e})` : ""}: <M>{x.d}</M></p>
      ))}
      {(l.keys.length > 0 || l.tricks.length > 0) && (
        <ul>
          {[...l.keys, ...l.tricks].map((x) => <li key={x}><M>{x}</M></li>)}
        </ul>
      )}
      {l.memory.map((x) => (
        <p key={x} className="note-memory"><Lightbulb aria-hidden /><span className="sr-only">{remember}: </span><span><M>{x}</M></span></p>
      ))}
    </div>
  );
}
