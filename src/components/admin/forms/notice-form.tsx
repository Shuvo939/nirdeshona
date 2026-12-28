"use client";

import { useRouter } from "next/navigation";
import { removeNotice, saveNotice } from "@/app/actions/notices";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Card, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { NOTICE_KINDS } from "@/lib/notices/rules";

export type NoticeDraft = {
  id: string;
  slug: string;
  kind: string;
  titleBn: string;
  titleEn: string | null;
  bodyBn: string;
  bodyEn: string;
  linkUrl: string | null;
  fileKey: string | null;
  pinned: boolean;
  banner: boolean;
  bannerUntil: string | null;
  status: string;
};

export function NoticeForm({ n, base }: { n?: NoticeDraft; base: string }) {
  const router = useRouter();
  return (
    <ActionForm
      action={saveNotice}
      redirectTo={`${base}/{id}`}
      submitLabel={n ? "Save notice" : "Create notice"}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]"
      extraButtons={
        n ? (
          <ConfirmButton
            onConfirm={async () => {
              await removeNotice(n.id);
              router.push(base);
            }}
          >
            Delete
          </ConfirmButton>
        ) : undefined
      }
    >
      {(s) => {
        const e = s?.fieldErrors ?? {};
        return (
          <>
            <input type="hidden" name="id" value={n?.id ?? ""} />
            <Card className="flex flex-col gap-3">
              <Label text="Title (বাংলা)" error={e.titleBn}>
                <input name="titleBn" required defaultValue={n?.titleBn} placeholder="ডিসেম্বর মাসের মডেল টেস্টের সময়সূচি" className={input} />
              </Label>
              <Label text="Title (English)" hint="Also used for the address" error={e.titleEn}>
                <input name="titleEn" defaultValue={n?.titleEn ?? ""} placeholder="December model test schedule" className={input} />
              </Label>
              <Label text="Text (বাংলা, Markdown)" error={e.bodyBn}>
                <textarea name="bodyBn" rows={10} defaultValue={n?.bodyBn} className={input} />
              </Label>
              <Label text="Text (English, Markdown)" hint="Empty = the Bangla text is shown" error={e.bodyEn}>
                <textarea name="bodyEn" rows={6} defaultValue={n?.bodyEn} className={input} />
              </Label>
              <Label text="Link" hint="A site path such as /exams or a full https:// link (official notice, form…)" error={e.linkUrl}>
                <input name="linkUrl" defaultValue={n?.linkUrl ?? ""} placeholder="/exams" className={input} />
              </Label>
            </Card>
            <div className="flex flex-col gap-4">
              <Card className="flex flex-col gap-3">
                <Label text="Status">
                  <select name="status" defaultValue={n?.status ?? "draft"} className={input}>
                    {["draft", "published", "archived"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Label>
                <Label text="Kind">
                  <select name="kind" defaultValue={n?.kind ?? "general"} className={input}>
                    {NOTICE_KINDS.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="pinned" defaultChecked={n?.pinned} className="size-4" /> Pin to the top of /notices
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="banner" defaultChecked={n?.banner} className="size-4" /> Show as the strip on every page
                </label>
                <Label text="Strip until (last day)" hint="Empty = until you untick it. Only the newest strip notice shows." error={e.bannerUntil}>
                  <input name="bannerUntil" type="date" defaultValue={n?.bannerUntil ?? ""} className={input} />
                </Label>
                <Label text="Address" hint="Empty = from the English title" error={e.slug}>
                  <input name="slug" defaultValue={n?.slug} className={input} />
                </Label>
              </Card>
              <Card className="flex flex-col gap-2">
                <p className="text-sm font-medium">Attachment (PDF or picture)</p>
                <UploadField name="fileKey" folder="notices" kind="file" defaultKey={n?.fileKey} accept="application/pdf,image/*" />
              </Card>
            </div>
          </>
        );
      }}
    </ActionForm>
  );
}
