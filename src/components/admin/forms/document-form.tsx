"use client";

import { useRouter } from "next/navigation";
import { deleteDocument, saveDocument } from "@/app/actions/content";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Card, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";

type Doc = { id: string; categoryId: string | null; slug: string; titleBn: string; titleEn: string; descriptionBn: string | null; descriptionEn: string | null; fileKey: string | null; fileName: string | null; sourceUrl: string | null; status: string };

export function DocumentForm({ categories, doc, base }: { categories: { id: string; nameEn: string; nameBn: string }[]; doc?: Doc; base: string }) {
  const router = useRouter();
  return (
    <ActionForm action={saveDocument} redirectTo={`${base}/{id}`} submitLabel={doc ? "Save document" : "Create document"} className="grid gap-5 lg:grid-cols-[1fr_300px]"
      extraButtons={doc ? <ConfirmButton onConfirm={async () => { await deleteDocument(doc.id); router.push(base); }}>Delete</ConfirmButton> : undefined}>
      {(s) => (
        <>
          <input type="hidden" name="id" value={doc?.id ?? ""} />
          <Card className="grid gap-3 sm:grid-cols-2">
            <Label text="Title (বাংলা)" error={s?.fieldErrors?.titleBn}><input name="titleBn" required defaultValue={doc?.titleBn} className={input} /></Label>
            <Label text="Title (English)" error={s?.fieldErrors?.titleEn}><input name="titleEn" required defaultValue={doc?.titleEn} className={input} /></Label>
            <Label text="Description (বাংলা)"><textarea name="descriptionBn" rows={3} defaultValue={doc?.descriptionBn ?? ""} className={input} /></Label>
            <Label text="Description (English)"><textarea name="descriptionEn" rows={3} defaultValue={doc?.descriptionEn ?? ""} className={input} /></Label>
            <Label text="Official source link" hint="e.g. the government page where the form lives" error={s?.fieldErrors?.sourceUrl} className="sm:col-span-2">
              <input name="sourceUrl" type="url" defaultValue={doc?.sourceUrl ?? ""} placeholder="https://" className={input} />
            </Label>
            <Label text="Slug" hint="Empty = from the English title" error={s?.fieldErrors?.slug}><input name="slug" defaultValue={doc?.slug} className={input} /></Label>
          </Card>
          <div className="flex flex-col gap-4">
            <Card className="flex flex-col gap-3">
              <Label text="Status">
                <select name="status" defaultValue={doc?.status ?? "draft"} className={input}>
                  {["draft", "published", "archived"].map((x) => <option key={x}>{x}</option>)}
                </select>
              </Label>
              <Label text="Category">
                <select name="categoryId" defaultValue={doc?.categoryId ?? ""} className={input}>
                  <option value="">— none —</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn} · {c.nameBn}</option>)}
                </select>
              </Label>
            </Card>
            <Card className="flex flex-col gap-2">
              <p className="text-sm font-medium">File (PDF / Word)</p>
              <UploadField name="fileKey" folder="documents" kind="file" defaultKey={doc?.fileKey} defaultName={doc?.fileName} />
              {s?.fieldErrors?.fileKey && <p className="text-xs text-danger">{s.fieldErrors.fileKey}</p>}
            </Card>
          </div>
        </>
      )}
    </ActionForm>
  );
}
