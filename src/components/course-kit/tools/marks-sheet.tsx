"use client";

import { useEffect, useRef, useState } from "react";

import { Bookmark, Check, EllipsisVertical, Trash2, X } from "@/components/icons";
import { GroupTitle } from "@/components/course-kit/app-list";
import type { Outline } from "@/components/course-kit/course-shell-client";
import { useCourseMe } from "@/components/course-kit/me";
import { useCoursePrefs } from "@/components/course-kit/prefs";
import Link from "@/components/ui/link";
import { Popover } from "@/components/ui/popover";
import { Overlay } from "@/components/ui/sheet";
import { SelectBox, useConfirm, useSelection } from "@/components/ui/confirm";
import { formatNumber } from "@/lib/i18n/config";
import { MARK_TAGS, type MarkTag } from "@/lib/ict/prefs";
import { cn } from "@/lib/utils";

import type { ToolProps } from "./shared";
import { useKit } from "../kit-context";

/** Bookmarked lessons, by chapter, filtered by tag. Each row has its own menu (tag, remove); a long press or right click starts picking several. Removing always asks in a popup. */
export default function MarksSheet({ locale, T, close, onClose, outline }: ToolProps & { outline: Outline }) {
  const kit = useKit();
  const { marks, mark, unmark } = useCoursePrefs();
  const sel = useSelection();
  const [confirm, dialog] = useConfirm(locale);
  const { me } = useCourseMe();
  const [tag, setTag] = useState<MarkTag | null>(null);
  const n = (x: number) => formatNumber(x, locale);
  const count = (t: MarkTag | null) => Object.values(marks).filter((m) => !t || m.tag === t).length;
  const chapters = outline.map((c) => ({ ...c, lessons: c.lessons.filter((l) => marks[l.key] && (!tag || marks[l.key].tag === tag)) })).filter((c) => c.lessons.length);
  const remove = async (list: string[]) => {
    const keys = list.filter((k) => marks[k]);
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
                <button type="button" onClick={() => void remove([...sel.ids])} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-danger px-3.5 text-sm font-semibold text-white">
                  <Trash2 className="size-4" /> {T.remove}
                </button>
              )}
              <button type="button" onClick={sel.stop} aria-label={T.cancel} title={T.cancel} className="grid size-9 shrink-0 place-items-center rounded-xl hover:bg-background/15">
                <X className="size-5" />
              </button>
            </div>
          ) : null}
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
                  <MarkRow
                    key={l.key}
                    title={l.title}
                    href={`/${locale}${kit.path}/${c.slug}/${l.slug}`}
                    tag={marks[l.key].tag}
                    done={!!me?.lessons[l.key]?.done}
                    T={T}
                    selecting={sel.on}
                    selected={sel.has(l.key)}
                    onToggle={() => sel.toggle(l.key)}
                    onHold={() => sel.startWith(l.key)}
                    onTag={(t) => mark(l.key, t)}
                    onRemove={() => void remove([l.key])}
                    onOpen={onClose}
                  />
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

const HOLD_MS = 450;

function MarkRow({ title, href, tag, done, T, selecting, selected, onToggle, onHold, onTag, onRemove, onOpen }: { title: string; href: string; tag: MarkTag; done: boolean; T: ToolProps["T"]; selecting: boolean; selected: boolean; onToggle: () => void; onHold: () => void; onTag: (t: MarkTag) => void; onRemove: () => void; onOpen: () => void }) {
  const [menu, setMenu] = useState(false);
  const dots = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const from = useRef({ x: 0, y: 0 });
  // The click that ends a long press must not open the lesson or untick the row.
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const item = "flex h-10 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm font-semibold hover:bg-muted";
  return (
    <li
      className={cn("flex select-none items-center gap-1 pl-4 pr-1.5 [-webkit-touch-callout:none]", selected && "bg-muted/60")}
      onPointerDown={(e) => {
        held.current = false;
        if (selecting || e.button !== 0 || dots.current?.contains(e.target as Node)) return;
        from.current = { x: e.clientX, y: e.clientY };
        stop();
        timer.current = window.setTimeout(() => {
          held.current = true;
          navigator.vibrate?.(12);
          onHold();
        }, HOLD_MS);
      }}
      onPointerMove={(e) => Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 10 && stop()}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => {
        e.preventDefault();
        stop();
        if (!selecting && !held.current) onHold();
      }}
      onClickCapture={(e) => {
        if (!held.current) return;
        held.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {selecting && <span className="-ml-2.5"><SelectBox checked={selected} onChange={onToggle} label={title} /></span>}
      <Link
        href={href}
        draggable={false}
        onClick={(e) => {
          if (!selecting) return onOpen();
          e.preventDefault();
          onToggle();
        }}
        className="min-w-0 flex-1 py-3"
      >
        <span className="block font-semibold leading-snug">
          {title}
          {done && <Check className="ml-1.5 inline size-4 text-success" aria-label={T.done} />}
        </span>
        <span className="mt-0.5 block text-[13px] text-muted-foreground">{T.tags[tag]}</span>
      </Link>
      {!selecting && (
        <button ref={dots} type="button" onClick={() => setMenu((x) => !x)} aria-haspopup="menu" aria-expanded={menu} aria-label={`${T.options}: ${title}`} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
          <EllipsisVertical className="size-5" />
        </button>
      )}
      <Popover open={menu} onClose={() => setMenu(false)} anchor={dots} width={208} label={T.options} className="p-1.5">
        {MARK_TAGS.map((t) => (
          <button key={t} type="button" aria-pressed={tag === t} onClick={() => (onTag(t), setMenu(false))} className={item}>
            <Check className={cn("size-4 shrink-0", tag !== t && "opacity-0")} /> {T.tags[t]}
          </button>
        ))}
        <span className="my-1 block h-px bg-border" />
        <button type="button" onClick={() => (setMenu(false), onRemove())} className={cn(item, "text-danger")}>
          <Trash2 className="size-4 shrink-0" /> {T.unmark}
        </button>
      </Popover>
    </li>
  );
}
