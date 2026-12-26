"use client";

import { Loader2, Megaphone, Pin } from "@/components/icons";
import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";

import { MATH_PARTS, MD_MATH } from "@/components/content/md-math";
import type { Announcement } from "@/lib/courses/news";
import { formatDate, type Locale } from "@/lib/i18n/config";
import { COURSE_PANELS } from "@/lib/i18n/course-panels";
import { cn } from "@/lib/utils";

import { markNewsSeen, newsSeen } from "./panel-store";

type News = { locked: boolean; items: Announcement[] };

/** The course team's announcements: pinned first, new ones marked until this browser has shown them. */
export function NewsList({ courseId, locale, className }: { courseId: string; locale: Locale; className?: string }) {
  const T = COURSE_PANELS[locale];
  const [news, setNews] = useState<News | null>(null);
  const [failed, setFailed] = useState(false);
  const [seen] = useState(() => (typeof window === "undefined" ? "" : newsSeen(courseId)));

  const load = useCallback(async () => {
    const r = await fetch(`/api/courses/news?course=${courseId}`, { cache: "no-store" }).catch(() => null);
    const j = r?.ok ? ((await r.json().catch(() => null)) as News | null) : null;
    setFailed(!j);
    if (!j) return;
    setNews(j);
    const newest = j.items.reduce((m, i) => (i.createdAt > m ? i.createdAt : m), "");
    if (newest) markNewsSeen(courseId, newest);
  }, [courseId]);
  useEffect(() => {
    queueMicrotask(() => void load());
  }, [load]);

  if (failed)
    return (
      <p className="m-4 rounded-2xl bg-muted p-4 text-center text-sm text-muted-foreground">
        {T.loadFailed}{" "}
        <button type="button" onClick={() => void load()} className="font-semibold text-foreground underline">
          {T.retry}
        </button>
      </p>
    );
  if (!news)
    return (
      <p className="grid place-items-center py-14 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </p>
    );
  if (!news.items.length)
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center text-muted-foreground">
        <Megaphone className="size-9" />
        <p className="max-w-xs text-[15px] leading-relaxed">{T.newsEmpty}</p>
      </div>
    );
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {news.locked && <p className="rounded-2xl bg-muted px-4 py-3 text-sm">{T.newsLocked}</p>}
      <ul className="flex flex-col gap-3">
        {news.items.map((i) => (
          <li key={i.id} className={cn("rounded-3xl border p-4 sm:p-5", i.pinned ? "border-foreground/30" : "border-border")}>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              {i.createdAt > seen && <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-on-accent">{T.isNew}</span>}
              {i.pinned && (
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <Pin className="size-3.5" /> {T.pinned}
                </span>
              )}
              <span>{formatDate(i.createdAt, locale)}</span>
              {i.by && <span>{i.by}</span>}
              {i.updatedAt.slice(0, 16) > i.createdAt.slice(0, 16) && <span>({T.edited})</span>}
            </p>
            <h3 className="mt-1.5 text-lg font-bold leading-snug">{i.title}</h3>
            {i.body && (
              <div className="prose-nd mt-2 break-words text-[15px]">
                <ReactMarkdown remarkPlugins={MD_MATH} components={{ ...MATH_PARTS, a: ({ href, children }) => <a href={href} target="_blank" rel="noopener">{children}</a> }}>
                  {i.body}
                </ReactMarkdown>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function NewsPanel({ course, locale }: { course: { id: string }; locale: Locale }) {
  return <NewsList courseId={course.id} locale={locale} className="p-4 pb-10" />;
}
