"use client";

import { useEffect, useRef, useState } from "react";

import { Briefcase, Check, ChevronRight, Copy, FileCheck2, FileText, GraduationCap, Newspaper, Paperclip, Pencil, Quote, Users, Wrench } from "@/components/icons";
import Link from "@/components/ui/link";
import type { DishaCard, DishaMsg } from "@/lib/browser/disha-store";
import type { Locale } from "@/lib/i18n/config";
import { dishaText } from "@/lib/i18n/disha";
import { QUESTION_MAX } from "@/lib/ict/tutor-rules";
import { cn } from "@/lib/utils";

/** What the reader wrote: at the right, in a light bubble; it can be copied, and edited to be asked again from there. */
export function MyTurn({ m, locale, labels: L, last, onEdit }: { m: Extract<DishaMsg, { from: "user" }>; locale: Locale; labels: { photoSent: string; withCode: string }; /** The newest one: its buttons always show. */ last: boolean; /** Not there while an answer is on its way, or when its photo or code is gone. */ onEdit?: (text: string) => void }) {
  const T = dishaText(locale);
  const [text, setText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const editing = text !== null && !!onEdit;
  useEffect(() => {
    if (!editing) return;
    const el = box.current!;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);
  const btn = "grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground";

  if (editing)
    return (
      <li data-mine className="rounded-3xl bg-muted p-2">
        <textarea
          ref={box}
          value={text}
          rows={Math.min(8, Math.max(2, text.split("\n").length))}
          maxLength={QUESTION_MAX}
          aria-label={T.turn.edit}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setText(null);
            }
          }}
          className="block w-full resize-none bg-transparent px-2.5 py-1.5 text-[15px] leading-relaxed outline-none"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setText(null)} className="h-10 rounded-full border border-border bg-background px-4 text-sm font-semibold">
            {T.turn.cancel}
          </button>
          <button type="button" disabled={!text.trim()} onClick={() => (setText(null), onEdit(text))} className="h-10 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-40">
            {T.turn.again}
          </button>
        </div>
      </li>
    );
  return (
    <li data-mine className="group -mb-3 flex flex-col items-end">
      <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-muted px-4 py-2.5 text-[15px] leading-relaxed">
        {/* eslint-disable-next-line @next/next/no-img-element -- a data: thumbnail kept on this device */}
        {m.pic && <img src={m.pic} alt={L.photoSent} className="mb-2 max-h-48 rounded-xl" />}
        {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
        {m.code && (
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Paperclip className="size-3.5" /> {L.withCode}
          </p>
        )}
      </div>
      {m.text && (
        <div className={cn("mt-0.5 flex transition", !last && "opacity-0 focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:hidden")}>
          <button
            type="button"
            aria-label={copied ? T.after.copied : T.after.copy}
            title={T.after.copy}
            onClick={() =>
              void navigator.clipboard
                .writeText(m.text)
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                })
                .catch(() => {})
            }
            className={btn}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </button>
          {onEdit && (
            <button type="button" aria-label={T.turn.edit} title={T.turn.edit} onClick={() => setText(m.text)} className={btn}>
              <Pencil className="size-4" />
            </button>
          )}
        </div>
      )}
    </li>
  );
}

const KINDS: [RegExp, typeof FileText][] = [
  [/\/(courses|ict|english-2nd|english-1st)(\/|$)/, GraduationCap],
  [/\/(exams|questions|results)(\/|$)/, FileCheck2],
  [/\/quotes(\/|$)/, Quote],
  [/\/(blog|articles)(\/|$)/, Newspaper],
  [/\/tools(\/|$)/, Wrench],
  [/\/community(\/|$)/, Users],
  [/\/(jobs|careers|circulars)(\/|$)/, Briefcase],
];

/** What Disha found on the site: a course, an exam, a post, each with its own sign. */
export function FoundCards({ cards }: { cards: DishaCard[] }) {
  return (
    <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border">
      {cards.map((c) => {
        const Icon = KINDS.find(([r]) => r.test(c.href))?.[1] ?? FileText;
        return (
          <li key={c.href + c.title}>
            <Link href={c.href} className="flex min-h-14 items-center gap-3 px-3 py-2.5 transition hover:bg-muted">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{c.title}</span>
                {c.sub && <span className="block truncate text-xs text-muted-foreground">{c.sub}</span>}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
