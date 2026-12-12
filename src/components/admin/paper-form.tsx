"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { retryPaperImport, startImport } from "@/app/actions/papers";

import { ActionForm } from "./action-form";
import { btnGhost, input, Label } from "./ui";
import { UploadField } from "./upload-field";

type Level = { id: string; nameEn: string; subjects: { id: string; nameEn: string; chapters: { id: string; label: string; hidden: boolean }[] }[] };

/** Upload a past paper and say what it is; the AI then reads it. */
export function PaperForm({ levels, maxMb }: { levels: Level[]; maxMb: number }) {
  const [subjectId, setSubjectId] = useState("");
  const [file, setFile] = useState<{ mime: string; name: string } | null>(null);
  const subject = levels.flatMap((l) => l.subjects).find((s) => s.id === subjectId);
  return (
    <ActionForm action={startImport} submitLabel="Read the paper">
      {(state) => (
        <>
          <Label text="Paper (PDF or photo)" hint={`Up to ${maxMb} MB. A long PDF works best split into parts of about 10 pages.`} error={state?.fieldErrors?.fileKey ?? state?.fieldErrors?.mime}>
            <UploadField name="fileKey" folder="past-papers" kind="file" accept="application/pdf,image/jpeg,image/png,image/webp" maxSide={2400} onUploaded={(u) => setFile({ mime: u.mime, name: u.name })} onClear={() => setFile(null)} />
          </Label>
          <input type="hidden" name="mime" value={file?.mime ?? ""} />
          <input type="hidden" name="fileName" value={file?.name ?? ""} />
          <Label text="Subject" error={state?.fieldErrors?.subjectId}>
            <select name="subjectId" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={input} required>
              <option value="">Pick a subject</option>
              {levels.map((l) =>
                l.subjects.length ? (
                  <optgroup key={l.id} label={l.nameEn}>
                    {l.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nameEn}
                      </option>
                    ))}
                  </optgroup>
                ) : null,
              )}
            </select>
          </Label>
          <Label text="Syllabus part (optional)">
            <select name="chapterId" key={subjectId} defaultValue="" className={input} disabled={!subject}>
              <option value="">—</option>
              {subject?.chapters.filter((c) => !c.hidden).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </Label>
          <div className="grid grid-cols-2 gap-3">
            <Label text="Exam" error={state?.fieldErrors?.exam}>
              <input name="exam" placeholder="SSC, 44th BCS" className={input} required />
            </Label>
            <Label text="Board / authority">
              <input name="authority" placeholder="dhaka, bpsc, du" className={input} />
            </Label>
            <Label text="Year" error={state?.fieldErrors?.year}>
              <input name="year" type="number" min={1950} max={2100} className={input} />
            </Label>
            <Label text="Paper / set">
              <input name="paperRef" placeholder="1st paper, set B" className={input} />
            </Label>
          </div>
          <Label text="Language of the paper">
            <select name="language" defaultValue="bn" className={input}>
              <option value="bn">Bangla</option>
              <option value="en">English</option>
            </select>
          </Label>
          <p className="text-xs text-muted-foreground">Only papers Nirdeshona may publish: its own collection or with permission.</p>
        </>
      )}
    </ActionForm>
  );
}

export function PaperRetry({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await retryPaperImport(id);
          router.refresh();
        })
      }
    >
      {pending ? "…" : "Try again"}
    </button>
  );
}
