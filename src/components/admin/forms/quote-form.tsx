"use client";

import { useState } from "react";

import { saveQuote } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { input, Label } from "@/components/admin/ui";
import { ChevronDown } from "@/components/icons";
import { cn } from "@/lib/utils";

export type EditableQuote = { id: string; categoryId: string | null; locale: string; text: string; author: string; source: string | null; status: string; sourceState: string; tags: string[]; context: string | null; meaning: string | null; original: string | null; translator: string | null; checkedUrl: string | null; staffNote: string | null };
export type QuoteChoices = { topics: { id: string; nameEn: string }[]; tags: { slug: string; name: string }[]; authors: string[] };

const MAX_TAGS = 6;
/** Tap to choose; the form still sends them as one line. */
function TagPick({ all, value }: { all: QuoteChoices["tags"]; value: string[] }) {
  const [on, setOn] = useState(value);
  return (
    <fieldset className="sm:col-span-2">
      <legend className="mb-1.5 text-sm font-medium">
        Tags <span className="font-normal text-muted-foreground">(for search and “For you”, never shown · up to {MAX_TAGS})</span>
      </legend>
      <input type="hidden" name="tags" value={on.join(",")} />
      <div className="flex flex-wrap gap-1.5">
        {all.map((t) => {
          const picked = on.includes(t.slug);
          return (
            <button
              key={t.slug}
              type="button"
              aria-pressed={picked}
              disabled={!picked && on.length >= MAX_TAGS}
              onClick={() => setOn(picked ? on.filter((x) => x !== t.slug) : [...on, t.slug])}
              className={cn("h-8 rounded-full px-3 text-[13px] font-medium transition active:scale-95 disabled:opacity-40", picked ? "bg-foreground text-background" : "bg-muted hover:bg-foreground/10")}
            >
              {t.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Adds or changes one quote, in a window beside the list. */
export function QuoteForm({ topics, tags, authors, quote, onSaved }: QuoteChoices & { quote?: EditableQuote; onSaved: () => void }) {
  return (
    <ActionForm action={saveQuote} onSaved={onSaved} submitLabel={quote ? "Save changes" : "Add quote"} className="grid gap-4 sm:grid-cols-2 [&>:last-child]:sm:col-span-2">
      {(s) => (
        <>
          <input type="hidden" name="id" value={quote?.id ?? ""} />
          <Label text="Quote" error={s?.fieldErrors?.text} className="sm:col-span-2"><textarea name="text" rows={5} required defaultValue={quote?.text} className={cn(input, "text-base leading-relaxed")} /></Label>
          <Label text="Author" error={s?.fieldErrors?.author}><input name="author" list="quote-authors" required autoComplete="off" defaultValue={quote?.author} className={input} /><datalist id="quote-authors">{authors.map((a) => <option key={a} value={a} />)}</datalist></Label>
          <Label text="Source (book, poem, year)" error={s?.fieldErrors?.source}><input name="source" defaultValue={quote?.source ?? ""} className={input} /></Label>
          <Label text="Topic"><select name="categoryId" defaultValue={quote?.categoryId ?? ""} className={input}><option value="">No topic</option>{topics.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</select></Label>
          <Label text="Language"><select name="locale" defaultValue={quote?.locale ?? "bn"} className={input}><option value="bn">Bangla</option><option value="en">English</option></select></Label>
          <Label text="Status"><select name="status" defaultValue={quote?.status ?? "published"} className={input}><option value="published">Published</option><option value="draft">Draft</option>{quote?.status === "review" && <option value="review">Waiting for a decision</option>}<option value="archived">Archived</option></select></Label>
          <Label text="Source checked?"><select name="sourceState" defaultValue={quote?.sourceState ?? "unsure"} className={input}><option value="unsure">Not certain (shown on the quote)</option><option value="checked">Checked in the source itself</option></select></Label>
          <TagPick all={tags} value={quote?.tags ?? []} />
          <details className="group rounded-2xl border border-border sm:col-span-2" open={!!(quote?.context || quote?.meaning || quote?.original || quote?.translator || quote?.checkedUrl || quote?.staffNote)}>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              Background, original words and staff note <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" />
            </summary>
            <div className="grid gap-4 border-t border-border p-4 sm:grid-cols-2">
              <Label text="When and why it was said"><textarea name="context" rows={3} defaultValue={quote?.context ?? ""} className={input} /></Label>
              <Label text="In plain words"><textarea name="meaning" rows={3} defaultValue={quote?.meaning ?? ""} className={input} /></Label>
              <Label text="In the original language"><textarea name="original" rows={3} defaultValue={quote?.original ?? ""} className={input} /></Label>
              <Label text="Translator"><input name="translator" defaultValue={quote?.translator ?? ""} className={input} /></Label>
              <Label text="Page where it was checked" error={s?.fieldErrors?.checkedUrl}><input name="checkedUrl" type="url" placeholder="https://" defaultValue={quote?.checkedUrl ?? ""} className={input} /></Label>
              <Label text="Note for staff (never shown)"><textarea name="staffNote" rows={3} defaultValue={quote?.staffNote ?? ""} className={input} /></Label>
            </div>
          </details>
        </>
      )}
    </ActionForm>
  );
}
