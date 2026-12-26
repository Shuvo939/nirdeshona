"use client";

import { useState } from "react";

import { Bookmark, Check, ListChecks, Trash2, X } from "@/components/icons";
import { GroupTitle } from "@/components/ict/app-list";
import type { Outline } from "@/components/ict/course-shell-client";
import { useIctMe } from "@/components/ict/me";
import { useIctPrefs } from "@/components/ict/prefs";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { SelectBox, useConfirm, useSelection } from "@/components/ui/confirm";
import { formatNumber } from "@/lib/i18n/config";
import { MARK_TAGS, type MarkTag } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import type { ToolProps } from "./shared";

/** Bookmarked lessons, by chapter, filtered by tag. Tags are changed here; "select" picks one or more lessons to remove (never all at once, always with a confirm popup). */
export default function MarksSheet({ locale, T, close, onClose, outline }: ToolProps & { outline: Outline }) {
  const { marks, mark, unmark } = useIctPrefs();
  const sel = useSelection();
  const [confirm, dialog] = useConfirm(locale);
  const { me } = useIctMe();
  const [tag, setTag] = useState<MarkTag | null>(null);
  const n = (x: number) => formatNumber(x, locale);
  const count = (t: MarkTag | null) => Object.values(marks).filter((m) => !t || m.tag === t).length;
  const chapters = outline.map((c) => ({ ...c, lessons: c.lessons.filter((l) => marks[l.key] && (!tag || marks[l.key].tag === tag)) })).filter((c) => c.lessons.length);
  const remove = async () => {
    const keys = [...sel.ids].filter((k) => marks[k]);
    if (!keys.length || !(await confirm({ title: T.removeMarks.replace("{n}", n(keys.length)), text: T.removeMarksText, mode: "forever", confirmLabel: T.removeYes }))) return;
    unmark(keys);
    sel.stop();
  };
  return (
    <Overlay open onClose={onClose} side="full" title={T.marks} closeLabel={close} bodyClassName="course-ui bg-[var(--canvas)]">
      {count(null) === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-card shadow-soft"><Bookmark className="size-7" /></span>
          <p className="max-w-xs leading-relaxed text-muted-foreground">{T.noMarks}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-5 px-4 pb-8 pt-4">
          {sel.on ? (
            <div className="sticky top-2 z-10 flex min-h-12 items-center gap-2 rounded-2xl bg-foreground py-1.5 pl-4 pr-1.5 text-background shadow-float">
              <p className="min-w-0 flex-1 text-sm font-semibold" aria-live="polite">{sel.ids.size ? T.selectedN.replace("{n}", n(sel.ids.size)) : T.selectHint}</p>
              {sel.ids.size > 0 && (
                <button type="button" onClick={remove} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-danger px-3.5 text-sm font-semibold text-white">
                  <Trash2 className="size-4" /> {T.remove}
                </button>
              )}
              <button type="button" onClick={sel.stop} aria-label={T.cancel} title={T.cancel} className="grid size-9 shrink-0 place-items-center rounded-xl hover:bg-background/15">
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <button type="button" onClick={sel.start} className="inline-flex h-10 items-center gap-1.5 self-end rounded-full bg-card px-4 text-sm font-semibold shadow-soft">
              <ListChecks className="size-4" /> {T.select}
            </button>
          )}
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
                  <li key={l.key} className={cn("px-4 py-3", sel.has(l.key) && "bg-muted/60")}>
                    <div className="flex items-start gap-2">
                      {sel.on && <span className="-ml-2"><SelectBox checked={sel.has(l.key)} onChange={() => sel.toggle(l.key)} label={l.title} /></span>}
                      <Link href={`/${locale}/ict/${c.slug}/${l.slug}`} onClick={onClose} className="min-w-0 flex-1 py-1 font-semibold leading-snug hover:underline">
                        {l.title}
                        {me?.lessons[l.key]?.done && <Check className="ml-1.5 inline size-4 text-success" aria-label={T.done} />}
                      </Link>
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
      {dialog}
    </Overlay>
  );
}
