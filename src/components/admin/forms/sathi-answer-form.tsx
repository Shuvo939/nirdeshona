"use client";

import { Plus, X } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteSathiAnswer, saveSathiAnswer } from "@/app/actions/sathi";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { input, Label } from "@/components/admin/ui";

type A = { id: string; locale: string; question: string; answers: string[]; keywords: string[]; kind: string; status: string };

/**
 * One learned answer: the question, its versions (Disha uses one at random each time, so a repeat
 * question doesn't get the same words), extra search words, kind and status.
 */
export function SathiAnswerForm({ answer, base, preset }: { answer?: A; base: string; preset?: { question: string; locale: string } }) {
  const router = useRouter();
  const [versions, setVersions] = useState<string[]>(answer?.answers.length ? answer.answers : ["", ""]);
  return (
    <ActionForm
      action={saveSathiAnswer}
      redirectTo={base}
      submitLabel={answer ? "Save answer" : "Add answer"}
      className="grid gap-4 sm:grid-cols-2"
      extraButtons={
        answer ? (
          <ConfirmButton
            onConfirm={async () => {
              await deleteSathiAnswer(answer.id);
              router.push(base);
            }}
          >
            Delete
          </ConfirmButton>
        ) : undefined
      }
    >
      {(s) => (
        <>
          <input type="hidden" name="id" value={answer?.id ?? ""} />
          <Label text="Question" error={s?.fieldErrors?.question} className="sm:col-span-2" hint="As students ask it. Close questions find this answer too.">
            <input name="question" required defaultValue={answer?.question ?? preset?.question} className={input} />
          </Label>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <p className="text-sm font-medium">Answer versions</p>
            <p className="-mt-1 text-xs text-muted-foreground">The same facts in different words. Disha picks one each time. Markdown and site links like /bn/exams work.</p>
            {versions.map((v, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea
                  name={`answer_${i}`}
                  rows={4}
                  value={v}
                  onChange={(e) => setVersions((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={`Version ${i + 1}`}
                  className={input}
                />
                {versions.length > 1 && (
                  <button type="button" onClick={() => setVersions((all) => all.filter((_, j) => j !== i))} aria-label={`Remove version ${i + 1}`} className="mt-1 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            ))}
            {s?.fieldErrors?.answer_0 && <p className="text-xs text-danger">{s.fieldErrors.answer_0}</p>}
            {versions.length < 5 && (
              <button type="button" onClick={() => setVersions((all) => [...all, ""])} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 text-sm font-semibold hover:bg-muted/70">
                <Plus className="size-4" /> Add a version
              </button>
            )}
          </div>
          <Label text="Extra search words" hint="Comma separated: other ways students say it." className="sm:col-span-2">
            <input name="keywords" defaultValue={answer?.keywords.join(", ")} className={input} />
          </Label>
          <Label text="Language">
            <select name="locale" defaultValue={answer?.locale ?? preset?.locale ?? "bn"} className={input}>
              <option value="bn">Bangla</option>
              <option value="en">English</option>
            </select>
          </Label>
          <Label text="Kind">
            <select name="kind" defaultValue={answer?.kind ?? "help"} className={input}>
              <option value="help">About Nirdeshona</option>
              <option value="study">Study / general knowledge</option>
            </select>
          </Label>
          <Label text="Status">
            <select name="status" defaultValue={answer?.status ?? "live"} className={input}>
              <option value="live">Live (Disha uses it)</option>
              <option value="hidden">Hidden</option>
            </select>
          </Label>
        </>
      )}
    </ActionForm>
  );
}
