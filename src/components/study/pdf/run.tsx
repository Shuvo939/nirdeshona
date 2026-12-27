"use client";

import { useRouter } from "next/navigation";

import { addMyCards } from "@/app/actions/own-cards";
import { toast } from "@/components/community/toast";
import { FileText, ListChecks, Repeat } from "@/components/icons";
import { handOver } from "@/lib/browser/draft";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { toolText } from "@/lib/i18n/tools";
import { jobMarkdown } from "@/lib/pdfchat/jobs";
import type { Run } from "@/lib/study/run-rules";
import { href } from "@/lib/utils";

import { NextSteps, ResultActions, Useful } from "../kit/result-actions";
import { PdfItems, PdfMarkdown, PdfPrint } from "./talk";

/** One saved summary, list of definitions or set of questions, opened from the history. */
export function PdfRun({ lang, run }: { lang: Locale; run: Run<"pdf"> }) {
  const S = toolText(lang);
  const T = S.pdf;
  const n = (v: number) => formatNumber(v, lang);
  const router = useRouter();
  const { answer, items } = run.result;
  const text = jobMarkdown({ answer, items });
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <section className="rounded-3xl bg-card p-5 text-[0.95rem] leading-relaxed shadow-soft sm:p-6" data-pdf-run>
        <h2 className="text-lg font-bold leading-snug">{run.title}</h2>
        <p className="mb-4 mt-1 text-sm text-muted-foreground">
          {T.jobs[run.input.job]}
          {run.input.pages && `, ${T.page.replace("{n}", run.input.pages)}`}
        </p>
        <PdfMarkdown text={answer} />
        {items.length > 0 && <PdfItems items={items} quiz={run.input.job !== "terms"} lang={lang} />}
      </section>
      <div className="flex flex-col gap-4 lg:sticky lg:top-20">
        <NextSteps
          lang={lang}
          steps={[
            ...(items.length
              ? [
                  {
                    icon: <Repeat className="size-4" />,
                    label: T.toCards,
                    onClick: () =>
                      void addMyCards(items, "pdf")
                        .then((k) => toast(k ? S.quiz.inReview.replace("{n}", n(k)) : S.cards.failed))
                        .catch(() => toast(S.cards.failed)),
                  },
                ]
              : []),
            { icon: <ListChecks className="size-4" />, label: T.quizFrom, onClick: () => (handOver("quiz", { text, title: run.title }), router.push(href(lang, "/study/quiz-maker"))) },
            { icon: <FileText className="size-4" />, label: T.backTo, href: href(lang, "/study/pdf") },
          ]}
        />
        <section className="flex flex-col gap-4 rounded-3xl bg-card p-5 shadow-soft">
          <ResultActions lang={lang} runId={run.id} shareKey={run.shareKey} title={run.title} text={text} pdf={<PdfPrint title={run.title} text={answer} items={items} />} />
          <Useful lang={lang} runId={run.id} helpful={run.helpful} />
        </section>
      </div>
    </div>
  );
}
