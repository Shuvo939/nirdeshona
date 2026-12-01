"use client";

import { deleteQuote, saveQuote } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

type Q = { id: string; categoryId: string | null; locale: string; text: string; author: string; source: string | null; status: string };

export function QuoteForm({ categories, quote, base }: { categories: { id: string; nameEn: string }[]; quote?: Q; base: string }) {
  return (
    <ActionForm action={saveQuote} redirectTo={base} submitLabel={quote ? "Save quote" : "Add quote"} className="grid gap-3 sm:grid-cols-2"
      extraButtons={quote ? <ConfirmButton onConfirm={async () => { await deleteQuote(quote.id); window.location.assign(base); }}>Delete</ConfirmButton> : undefined}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={quote?.id ?? ""} />
          <Label text="Quote" error={s?.fieldErrors?.text} className="sm:col-span-2"><textarea name="text" rows={3} required defaultValue={quote?.text} className={input} /></Label>
          <Label text="Author" error={s?.fieldErrors?.author}><input name="author" required defaultValue={quote?.author} className={input} /></Label>
          <Label text="Source (book, poem, year)"><input name="source" defaultValue={quote?.source ?? ""} className={input} /></Label>
          <Label text="Language"><select name="locale" defaultValue={quote?.locale ?? "bn"} className={input}><option value="bn">bn</option><option value="en">en</option></select></Label>
          <Label text="Category"><select name="categoryId" defaultValue={quote?.categoryId ?? ""} className={input}><option value="">— none —</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}</select></Label>
          <Label text="Status"><select name="status" defaultValue={quote?.status ?? "published"} className={input}>{["draft", "published", "archived"].map((x) => <option key={x}>{x}</option>)}</select></Label>
          <p className="self-end text-xs text-muted-foreground sm:col-span-2">Only publish quotes whose source you have checked; for modern authors keep quotes short.</p>
        </>
      )}
    </ActionForm>
  );
}
