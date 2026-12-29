"use client";

import { useState, useTransition } from "react";

import { changeQuotesAction } from "@/app/actions/quotes-admin";
import { toast } from "@/components/community/toast";
import { Archive, ArrowUpRight } from "@/components/icons";
import { whyMoved } from "@/lib/feed/priority-rules";
import type { quoteMovement } from "@/lib/quotes/admin";
import { quotePath } from "@/lib/quotes/path";

import { PriorityPill } from "./priority";

/** Quotes by how readers moved them, with the reason; the unused ones can be archived right here. */
export function QuoteMovement({ rows, lang, archive }: { rows: Awaited<ReturnType<typeof quoteMovement>>; lang: string; archive: boolean }) {
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [, start] = useTransition();
  const put = (id: string, away: boolean) =>
    start(async () => {
      setGone((g) => (away ? new Set([...g, id]) : new Set([...g].filter((x) => x !== id))));
      const n = await changeQuotesAction([id], { to: away ? "archived" : "published" }).catch(() => 0);
      if (!n) {
        setGone((g) => (away ? new Set([...g].filter((x) => x !== id)) : new Set([...g, id])));
        toast("That didn't work. Try again.");
      } else if (away) toast("Archived", undefined, { label: "Undo", run: () => put(id, false) });
      else toast("Back on the site");
    });
  return (
    <ul className="grid gap-3 xl:grid-cols-2">
      {rows.filter((r) => !gone.has(r.id)).map((r) => (
        <li key={r.id} className="flex flex-col rounded-3xl bg-card p-4 shadow-soft">
          <p className="whitespace-pre-line text-[15px] font-medium leading-relaxed">“{r.text}”</p>
          <p className="mt-1 text-sm text-muted-foreground">— {r.author}</p>
          <p className="mt-2 text-sm">{r.prio.people > 0 ? whyMoved(r.prio) : "Not shown to enough people yet."}</p>
          <div className="mt-auto flex items-center gap-2 pt-3 text-xs">
            <PriorityPill id={r.id} text={r.text} p={r.prio} />
            <span className="ml-auto flex items-center">
              <a href={`/${lang}${quotePath(r.slug, r.no)}`} target="_blank" rel="noreferrer" aria-label="See it on the site" title="See it on the site" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                <ArrowUpRight className="size-[18px]" />
              </a>
              {archive && (
                <button type="button" onClick={() => put(r.id, true)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground">
                  <Archive className="size-4" /> Archive
                </button>
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
