"use client";

import { useRouter } from "next/navigation";
import { removeCircular, saveCircular } from "@/app/actions/circulars";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Card, input, Label } from "@/components/admin/ui";
import { UploadField } from "@/components/admin/upload-field";
import { wantText, type Papers } from "@/lib/tools/pack/model";

export type CircularDraft = {
  id: string;
  slug: string;
  kind: string;
  titleBn: string;
  titleEn: string | null;
  organization: string;
  levelId: string | null;
  patternId: string | null;
  summary: string;
  posts: number | null;
  eligibility: string;
  fee: string;
  applyFrom: string | null;
  applyUntil: string | null;
  examDate: string | null;
  examNote: string;
  applyUrl: string | null;
  sourceUrl: string | null;
  fileKey: string | null;
  papers: Papers | null;
  status: string;
};

type Opt = { id: string; label: string };

export function CircularForm({ c, base, levels, patterns, followers }: { c?: CircularDraft; base: string; levels: Opt[]; patterns: { id: string; name: string }[]; followers?: number }) {
  const router = useRouter();
  return (
    <ActionForm
      action={saveCircular}
      redirectTo={`${base}/{id}`}
      submitLabel={c ? "Save circular" : "Create circular"}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]"
      extraButtons={
        c ? (
          <ConfirmButton
            onConfirm={async () => {
              await removeCircular(c.id);
              router.push(base);
            }}
          >
            {followers ? "Archive" : "Delete"}
          </ConfirmButton>
        ) : undefined
      }
    >
      {(s) => {
        const e = s?.fieldErrors ?? {};
        return (
          <>
            <input type="hidden" name="id" value={c?.id ?? ""} />
            <div className="flex flex-col gap-4">
              <Card className="grid gap-3 sm:grid-cols-2">
                <Label text="Title (বাংলা)" error={e.titleBn} className="sm:col-span-2">
                  <input name="titleBn" required defaultValue={c?.titleBn} placeholder="৪৭তম বিসিএস প্রিলিমিনারি — বিজ্ঞপ্তি" className={input} />
                </Label>
                <Label text="Title (English)" hint="Also used for the address" error={e.titleEn} className="sm:col-span-2">
                  <input name="titleEn" defaultValue={c?.titleEn ?? ""} placeholder="47th BCS preliminary — circular" className={input} />
                </Label>
                <Label text="Organisation" error={e.organization}>
                  <input name="organization" required defaultValue={c?.organization} placeholder="Bangladesh Public Service Commission" className={input} />
                </Label>
                <Label text="Posts / seats" error={e.posts}>
                  <input name="posts" type="number" min={1} defaultValue={c?.posts ?? ""} className={input} />
                </Label>
                <Label text="Eligibility" hint="Age, degree, results — as the circular says" error={e.eligibility} className="sm:col-span-2">
                  <textarea name="eligibility" rows={3} defaultValue={c?.eligibility} className={input} />
                </Label>
                <Label text="Application fee" error={e.fee}>
                  <input name="fee" defaultValue={c?.fee} placeholder="৭০০ টাকা (প্রতিবন্ধী ১০০)" className={input} />
                </Label>
                <Label text="Exam note" hint="e.g. MCQ preliminary, 200 marks" error={e.examNote}>
                  <input name="examNote" defaultValue={c?.examNote} className={input} />
                </Label>
                <Label text="Details (Markdown)" hint="Posts list, how to apply, documents to bring…" error={e.summary} className="sm:col-span-2">
                  <textarea name="summary" rows={8} defaultValue={c?.summary} className={input} />
                </Label>
              </Card>
              <Card className="grid gap-3 sm:grid-cols-3">
                <Label text="Applications open" error={e.applyFrom}>
                  <input name="applyFrom" type="date" defaultValue={c?.applyFrom ?? ""} className={input} />
                </Label>
                <Label text="Last date to apply" error={e.applyUntil}>
                  <input name="applyUntil" type="date" defaultValue={c?.applyUntil ?? ""} className={input} />
                </Label>
                <Label text="Exam date" error={e.examDate}>
                  <input name="examDate" type="date" defaultValue={c?.examDate ?? ""} className={input} />
                </Label>
                <Label text="Official circular link" error={e.sourceUrl} className="sm:col-span-3">
                  <input name="sourceUrl" type="url" defaultValue={c?.sourceUrl ?? ""} placeholder="https://bpsc.gov.bd/…" className={input} />
                </Label>
                <Label text="Apply link" error={e.applyUrl} className="sm:col-span-3">
                  <input name="applyUrl" type="url" defaultValue={c?.applyUrl ?? ""} placeholder="https://…teletalk.com.bd" className={input} />
                </Label>
              </Card>
              <Card className="grid gap-3 sm:grid-cols-3">
                <p className="text-sm text-muted-foreground sm:col-span-3">Papers and sizes, only if the circular states them. Readers prepare their files in exactly these sizes.</p>
                <Label text="Photo" error={e.photoSize}>
                  <input name="photoSize" defaultValue={wantText(c?.papers?.photo)} placeholder="300x300, 100 KB" className={input} />
                </Label>
                <Label text="Signature" error={e.signSize}>
                  <input name="signSize" defaultValue={wantText(c?.papers?.sign)} placeholder="300x80, 60 KB" className={input} />
                </Label>
                <Label text="Certificates (PDF)" error={e.certSize}>
                  <input name="certSize" defaultValue={wantText(c?.papers?.certs)} placeholder="1 MB" className={input} />
                </Label>
                <Label text="Other papers" hint="One on each line, e.g. NID, experience certificate" error={e.morePapers} className="sm:col-span-3">
                  <textarea name="morePapers" rows={2} defaultValue={c?.papers?.more?.join("\n")} className={input} />
                </Label>
              </Card>
            </div>
            <div className="flex flex-col gap-4">
              <Card className="flex flex-col gap-3">
                <Label text="Status">
                  <select name="status" defaultValue={c?.status ?? "draft"} className={input}>
                    {["draft", "published", "archived"].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </Label>
                <Label text="Kind">
                  <select name="kind" defaultValue={c?.kind ?? "job"} className={input}>
                    <option value="job">Job</option>
                    <option value="admission">Admission</option>
                  </select>
                </Label>
                <Label text="Level" hint="Its public model tests are suggested">
                  <select name="levelId" defaultValue={c?.levelId ?? ""} className={input}>
                    <option value="">— none —</option>
                    {levels.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label text="Exam pattern" hint="Model tests made from it come first">
                  <select name="patternId" defaultValue={c?.patternId ?? ""} className={input}>
                    <option value="">— none —</option>
                    {patterns.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label text="Address" hint="Empty = from the English title" error={e.slug}>
                  <input name="slug" defaultValue={c?.slug} className={input} />
                </Label>
              </Card>
              <Card className="flex flex-col gap-2">
                <p className="text-sm font-medium">Copy of the circular (PDF or photo)</p>
                <UploadField name="fileKey" folder="circulars" kind="file" defaultKey={c?.fileKey} accept="application/pdf,image/*" />
                <p className="text-xs text-muted-foreground">Publishing needs the official link or this copy.</p>
              </Card>
            </div>
          </>
        );
      }}
    </ActionForm>
  );
}
