"use client";

import { useRouter } from "next/navigation";
import { removeSurvey, saveSurvey } from "@/app/actions/surveys";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Card, input, Label } from "@/components/admin/ui";
import type { SurveyQuestion } from "@/lib/surveys/rules";

import { SurveyQuestions } from "./survey-questions";

export type SurveyDraft = {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  introBn: string;
  introEn: string;
  questions: SurveyQuestion[];
  audience: string;
  showResults: boolean;
  closesOn: string | null;
  status: string;
};

export function SurveyEditForm({ s, base, responses }: { s?: SurveyDraft; base: string; responses: number }) {
  const router = useRouter();
  return (
    <ActionForm
      action={saveSurvey}
      redirectTo={`${base}/{id}`}
      submitLabel={s ? "Save survey" : "Create survey"}
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]"
      extraButtons={
        s ? (
          <ConfirmButton
            onConfirm={async () => {
              await removeSurvey(s.id);
              router.push(base);
            }}
          >
            {responses ? "Close" : "Delete"}
          </ConfirmButton>
        ) : undefined
      }
    >
      {(st) => {
        const e = st?.fieldErrors ?? {};
        return (
          <>
            <input type="hidden" name="id" value={s?.id ?? ""} />
            <div className="flex min-w-0 flex-col gap-5">
              <Card className="flex flex-col gap-3">
                <Label text="Title (বাংলা)" error={e.titleBn}>
                  <input name="titleBn" required defaultValue={s?.titleBn} placeholder="পরীক্ষার প্রস্তুতি নিয়ে জরিপ" className={input} />
                </Label>
                <Label text="Title (English)" hint="Also used for the address" error={e.titleEn}>
                  <input name="titleEn" defaultValue={s?.titleEn} placeholder="Exam preparation survey" className={input} />
                </Label>
                <Label text="Introduction (বাংলা, Markdown)" hint="Why you ask and how long it takes" error={e.introBn}>
                  <textarea name="introBn" rows={4} defaultValue={s?.introBn} className={input} />
                </Label>
                <Label text="Introduction (English, Markdown)" hint="Empty = the Bangla text is shown" error={e.introEn}>
                  <textarea name="introEn" rows={3} defaultValue={s?.introEn} className={input} />
                </Label>
              </Card>
              <Card className="flex flex-col gap-3">
                <h2 className="font-semibold">Questions</h2>
                {responses > 0 && <p className="text-xs text-muted-foreground">This survey has answers: you can reword questions and add new ones or options, but not remove them or change their type.</p>}
                <SurveyQuestions initial={s?.questions ?? []} locked={responses > 0} error={e.questions} />
              </Card>
            </div>
            <Card className="flex h-fit flex-col gap-3">
              <Label text="Status" hint="Only open surveys take answers">
                <select name="status" defaultValue={s?.status ?? "draft"} className={input}>
                  {["draft", "open", "closed"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Label>
              <Label text="Who can answer">
                <select name="audience" defaultValue={s?.audience ?? "all"} className={input}>
                  <option value="all">Everyone (guests solve a captcha)</option>
                  <option value="members">Signed-in members, once each</option>
                </select>
              </Label>
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="showResults" defaultChecked={s?.showResults ?? true} className="mt-0.5" />
                <span>Show choice and rating totals to people who answered, and to everyone once closed. Written answers stay private.</span>
              </label>
              <Label text="Last day" hint="Empty = until you close it" error={e.closesOn}>
                <input name="closesOn" type="date" defaultValue={s?.closesOn ?? ""} className={input} />
              </Label>
              <Label text="Address" hint="Empty = from the English title" error={e.slug}>
                <input name="slug" defaultValue={s?.slug} className={input} />
              </Label>
            </Card>
          </>
        );
      }}
    </ActionForm>
  );
}
