"use client";

import dynamic from "next/dynamic";

import type { RichEditorProps } from "@/components/editor/rich-editor";

/*
 * Every Markdown field on the site (articles, blog, courses, lessons, questions) uses the
 * what-you-see editor in components/editor. It is loaded only where an editor is on the page;
 * until it arrives, a plain textarea with the same name keeps the form usable.
 */
const RichEditor = dynamic(() => import("@/components/editor/rich-editor"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl border border-border bg-muted/40" aria-busy />,
});

export function MarkdownEditor(props: RichEditorProps) {
  return <RichEditor {...props} />;
}
