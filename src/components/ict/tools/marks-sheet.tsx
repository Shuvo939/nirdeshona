"use client";

import { useState } from "react";

import { Bookmark, Check, X } from "@/components/icons";
import { GroupTitle } from "@/components/ict/app-list";
import type { Outline } from "@/components/ict/course-shell-client";
import { useIctMe } from "@/components/ict/me";
import { useIctPrefs } from "@/components/ict/prefs";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { formatNumber } from "@/lib/i18n/config";
import { MARK_TAGS, type MarkTag } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import type { ToolProps } from "./shared";

/** Bookmarked lessons, by chapter, filtered by tag; a tag is changed or a bookmark removed right here. */
export default function MarksSheet({ locale, T, close, onClose, outline }: ToolProps & { outline: Outline }) {
  const { marks, mark } = useIctPrefs();
  const { me } = useIctMe();
  const [tag, setTag] = useState<MarkTag | null>(null);
  const n = (x: number) => formatNumber(x, locale);
  const count = (t: MarkTag | null) => Object.values(marks).filter((m) => !t || m.tag === t).length;
  const chapters = outline.map((c) => ({ ...c, lessons: c.lessons.filter((l) => marks[l.key] && (!tag || marks[l.key].tag === tag)) })).filter((c) => c.lessons.length);
  return (
    <Overlay open onClose={onClose} side="full" title={T.marks} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      {count(null) === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-card shadow-soft"><Bookmark className="size-7" /></span>
          <p className="max-w-xs leading-relaxed text-muted-foreground">{T.noMarks}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 pb-8 pt-4">
          <div className="nd-scroll-thin flex gap-2 overflow-x-auto" role="group" aria-label={T.marks}>
            {([null, ...MARK_TAGS] as const).map((t) => (
              <button key={t ?? "all"} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={cn("h-10 shrink-0 rounded-full px-4 text-sm font-semibold", tag === t ? "bg-foreground text-background" : "bg-card shadow-soft")}>
                {t ? T.tags[t] : T.all} {n(count(t))}
              </button>
            ))}
          </div>
          {chapters.length === 0 && <p className="py-8 text-center text-muted-foreground">{T.noneInTag}</p>}
          {chapters.map((c) => (
            <section key={c.n}>
              <GroupTitle>{c.title}</GroupTitle>
              <ul className="divide-y divide-border rounded-2xl bg-card shadow-soft">
                {c.lessons.map((l) => (
                  <li key={l.key} className="px-4 py-3">
                    <div className="flex items-start gap-2">
                      <Link href={`/${locale}/ict/${c.slug}/${l.slug}`} onClick={onClose} className="min-w-0 flex-1 py-1 font-semibold leading-snug hover:underline">
                        {l.title}
                        {me?.lessons[l.key]?.done && <Check className="ml-1.5 inline size-4 text-success" aria-label={T.done} />}
                      </Link>
                      <button type="button" onClick={() => mark(l.key, null)} aria-label={`${T.unmark}: ${l.title}`} title={T.unmark} className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                        <X className="size-4" />
                      </button>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {MARK_TAGS.map((t) => (
                        <button key={t} type="button" aria-pressed={marks[l.key].tag === t} onClick={() => mark(l.key, t)} className={cn("h-8 rounded-full px-3 text-[13px] font-semibold", marks[l.key].tag === t ? "bg-foreground text-background" : "bg-muted text-muted-foreground")}>
                          {T.tags[t]}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Overlay>
  );
}
