"use client";

import { deleteQuote, saveQuote } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

type Q = { id: string; categoryId: string | null; locale: string; text: string; author: string; source: string | null; status: string; sourceState: string; tags: string[]; context: string | null; meaning: string | null; original: string | null; translator: string | null; checkedUrl: string | null; staffNote: string | null };

export function QuoteForm({ categories, tags, authors, quote, base }: { tags: { slug: string; name: string }[]; authors: string[]; categories: { id: string; nameEn: string }[]; quote?: Q; base: string }) {
  return (
    <ActionForm action={saveQuote} redirectTo={base} submitLabel={quote ? "Save quote" : "Add quote"} className="grid gap-3 sm:grid-cols-2"
      extraButtons={quote ? <ConfirmButton onConfirm={async () => { await deleteQuote(quote.id); window.location.assign(base); }}>Delete</ConfirmButton> : undefined}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={quote?.id ?? ""} />
          <Label text="Quote" error={s?.fieldErrors?.text} className="sm:col-span-2"><textarea name="text" rows={3} required defaultValue={quote?.text} className={input} /></Label>
          <Label text="Author" error={s?.fieldErrors?.author}><input name="author" list="quote-authors" required defaultValue={quote?.author} className={input} /><datalist id="quote-authors">{authors.map((a) => <option key={a} value={a} />)}</datalist></Label>
          <Label text="Source (book, poem, year)" error={s?.fieldErrors?.source}><input name="source" defaultValue={quote?.source ?? ""} className={input} /></Label>
          <Label text="Language"><select name="locale" defaultValue={quote?.locale ?? "bn"} className={input}><option value="bn">bn</option><option value="en">en</option></select></Label>
          <Label text="Category"><select name="categoryId" defaultValue={quote?.categoryId ?? ""} className={input}><option value="">— none —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</select></Label>
          <Label text="Status"><select name="status" defaultValue={quote?.status ?? "published"} className={input}>{["draft", ...(quote?.status === "review" ? ["review"] : []), "published", "archived"].map((x) => <option key={x}>{x}</option>)}</select></Label>
          <Label text="Source checked?"><select name="sourceState" defaultValue={quote?.sourceState ?? "unsure"} className={input}><option value="unsure">Not certain (shown on the quote)</option><option value="checked">Checked in the source itself</option></select></Label>
          <Label text="Page where it was checked (web address)" error={s?.fieldErrors?.checkedUrl}><input name="checkedUrl" type="url" defaultValue={quote?.checkedUrl ?? ""} className={input} /></Label>
          <Label text="Note for staff (never shown)"><input name="staffNote" defaultValue={quote?.staffNote ?? ""} className={input} /></Label>
          <Label text={`Tags, separated by commas (${tags.map((x) => x.slug).join(", ")})`} className="sm:col-span-2"><input name="tags" defaultValue={quote?.tags.join(", ") ?? ""} className={input} /></Label>
          <details className="sm:col-span-2" open={!!(quote?.context || quote?.meaning || quote?.original || quote?.translator)}>
            <summary className="cursor-pointer text-sm font-semibold">Background, meaning, original, translator (optional)</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Label text="Background: when and why it was said"><textarea name="context" rows={3} defaultValue={quote?.context ?? ""} className={input} /></Label>
              <Label text="In plain words"><textarea name="meaning" rows={3} defaultValue={quote?.meaning ?? ""} className={input} /></Label>
              <Label text="In the original language"><textarea name="original" rows={3} defaultValue={quote?.original ?? ""} className={input} /></Label>
              <Label text="Translator"><input name="translator" defaultValue={quote?.translator ?? ""} className={input} /></Label>
            </div>
          </details>
          <p className="self-end text-xs text-muted-foreground sm:col-span-2">Only publish quotes whose source you have checked; for modern authors keep quotes short.</p>
        </>
      )}
    </ActionForm>
  );
}
