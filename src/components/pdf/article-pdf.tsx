"use client";

import { useLayoutEffect, useRef } from "react";

import { formatDate, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { PdfShell } from "./pdf";

/*
 * Article PDF preset: title, section, author, dates and the article body. The body is copied from the
 * page (#bodyId) rather than rendered twice; buttons, embeds and practice widgets are hidden by .pdf-body.
 */
export type ArticlePdfData = { locale: Locale; title: string; kicker: string; author: string; published: string | null; readTime: string; url: string };

export function ArticlePdf({ data, bodyId, L }: { data: ArticlePdfData; bodyId: string; L: Dict["pdf"] }) {
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const src = document.getElementById(bodyId);
    if (!src || !body.current) return;
    body.current.innerHTML = src.innerHTML;
    // Lazy images must load now, and nothing in the copy keeps an id (no duplicate anchors).
    body.current.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
    body.current.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  }, [bodyId]);

  return (
    <PdfShell
      kind={data.kicker}
      footer={
        <>
          <span>
            {L.source}: {data.url}
          </span>
          <span>
            {L.generated}: {formatDate(new Date(), data.locale)}
          </span>
        </>
      }
    >
      <h1>{data.title}</h1>
      <p className="pdf-meta">
        {L.author}: {data.author}
        {data.published && ` · ${L.published}: ${data.published}`} · {L.readTime}: {data.readTime}
      </p>
      <div ref={body} className="pdf-body prose-nd" />
    </PdfShell>
  );
}
