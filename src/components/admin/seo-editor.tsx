"use client";

import { useState } from "react";

import { saveSeo } from "@/app/actions/seo";
import { ActionForm } from "@/components/admin/action-form";
import { input } from "@/components/admin/ui";
import { charLen, cut, SEO_LIMITS } from "@/lib/seo/audit";
import { cn } from "@/lib/utils";

/** Edit a post's search title and description, with counters and a results-page preview. */
export function SeoEditor({ id, title, excerpt, seoTitle, seoDescription, url }: { id: string; title: string; excerpt: string | null; seoTitle: string | null; seoDescription: string | null; url: string }) {
  const [t, setT] = useState(seoTitle ?? "");
  const [d, setD] = useState(seoDescription ?? "");
  const showT = t.trim() || title;
  const showD = (d.trim() || excerpt?.trim() || "").replace(/\s+/g, " ");
  const tl = charLen(showT);
  const dl = charLen(showD);
  const count = (n: number, ok: boolean) => <span className={cn("tabular-nums", ok ? "text-muted-foreground" : "font-semibold text-warning")}>{n}</span>;
  return (
    <ActionForm action={saveSeo} submitLabel="Save">
      {() => (
        <div className="flex flex-col gap-3">
          <input type="hidden" name="id" value={id} />
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between gap-2 font-medium">
              Search title <span className="text-xs font-normal">{count(tl, tl <= SEO_LIMITS.title)} / {SEO_LIMITS.title}</span>
            </span>
            <input name="seoTitle" value={t} onChange={(e) => setT(e.target.value)} placeholder={title} maxLength={200} className={input} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between gap-2 font-medium">
              Search description{" "}
              <span className="text-xs font-normal">
                {count(dl, dl >= SEO_LIMITS.descMin && dl <= SEO_LIMITS.descMax)} / {SEO_LIMITS.descMin}–{SEO_LIMITS.descMax}
              </span>
            </span>
            <textarea name="seoDescription" value={d} onChange={(e) => setD(e.target.value)} placeholder={excerpt ?? "What the post helps with, in one or two sentences."} maxLength={300} rows={3} className={input} />
          </label>
          <p className="text-xs text-muted-foreground">Leave empty to use the post&apos;s title and excerpt.</p>
          <div className="rounded-2xl border border-border bg-background p-3" aria-label="Search result preview">
            <p className="truncate text-xs text-muted-foreground">{url}</p>
            <p className="text-base font-medium text-primary">{cut(showT, SEO_LIMITS.title)}</p>
            <p className="text-sm text-muted-foreground">{showD ? cut(showD, SEO_LIMITS.descMax) : <em>No description: search engines pick a piece of the text.</em>}</p>
          </div>
        </div>
      )}
    </ActionForm>
  );
}
