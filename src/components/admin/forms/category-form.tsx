"use client";

import { deleteCategory, saveCategory } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

type Cat = { id: string; sectionId: string; parentId: string | null; slug: string; nameBn: string; nameEn: string; descriptionBn: string | null; descriptionEn: string | null; sort: number; isActive: boolean };

export function CategoryForm({ sections, category, base, canDelete }: { sections: { id: string; nameEn: string; categories: { id: string; nameEn: string }[] }[]; category?: Cat; base: string; canDelete: boolean }) {
  return (
    <ActionForm action={saveCategory} redirectTo={base} submitLabel={category ? "Save category" : "Add category"} className="grid gap-3 sm:grid-cols-2"
      extraButtons={category && canDelete ? <ConfirmButton onConfirm={async () => { const r = await deleteCategory(category.id); if (r?.error) alertError(r.error); else window.location.assign(base); }}>Delete</ConfirmButton> : undefined}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={category?.id ?? ""} />
          <Label text="Section">
            <select name="sectionId" defaultValue={category?.sectionId} className={input}>
              {sections.map((x) => <option key={x.id} value={x.id}>{x.nameEn}</option>)}
            </select>
          </Label>
          <Label text="Parent (optional)" error={s?.fieldErrors?.parentId}>
            <select name="parentId" defaultValue={category?.parentId ?? ""} className={input}>
              <option value="">— top level —</option>
              {sections.flatMap((x) => x.categories.map((c) => <option key={c.id} value={c.id}>{x.nameEn} › {c.nameEn}</option>))}
            </select>
          </Label>
          <Label text="Name (বাংলা)" error={s?.fieldErrors?.nameBn}><input name="nameBn" required defaultValue={category?.nameBn} className={input} /></Label>
          <Label text="Name (English)" error={s?.fieldErrors?.nameEn}><input name="nameEn" required defaultValue={category?.nameEn} className={input} /></Label>
          <Label text="Slug" hint="English letters/digits/dashes; empty = from English name" error={s?.fieldErrors?.slug}><input name="slug" defaultValue={category?.slug} className={input} /></Label>
          <Label text="Sort order"><input name="sort" type="number" min={0} defaultValue={category?.sort ?? 0} className={input} /></Label>
          <Label text="Description (বাংলা)"><textarea name="descriptionBn" rows={2} defaultValue={category?.descriptionBn ?? ""} className={input} /></Label>
          <Label text="Description (English)"><textarea name="descriptionEn" rows={2} defaultValue={category?.descriptionEn ?? ""} className={input} /></Label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={category?.isActive ?? true} /> Active (shown on the site)</label>
        </>
      )}
    </ActionForm>
  );
}

function alertError(msg: string) {
  const el = document.createElement("div");
  el.textContent = msg;
  el.className = "fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger shadow-lg";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}
