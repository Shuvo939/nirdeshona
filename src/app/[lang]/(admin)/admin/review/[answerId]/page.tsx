import { notFound } from "next/navigation";

import { Markdown } from "@/components/content/markdown";
import { ReviewForm } from "@/components/admin/forms/review-form";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { getAnswerForReview } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Grading — details" };

export default async function ReviewAnswer({ params }: PageProps<"/[lang]/admin/review/[answerId]">) {
  const { lang, answerId } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/.test(answerId)) notFound();
  await requireRole(lang, "teacher");
  const d = await getAnswerForReview(answerId);
  if (!d) notFound();
  const text = d.answer.response && "text" in d.answer.response ? d.answer.response.text : JSON.stringify(d.answer.response);
  const last = d.results[0];
  return (
    <>
      <AdminHeader title="Review answer" text={`${d.examTitle} · ${d.student}`} action={<Badge value={d.answer.status} />} />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-4">
          {d.parentStem && <Card className="bg-accent-soft"><Markdown className="prose-nd text-sm">{d.parentStem}</Markdown></Card>}
          <Card><p className="mb-1 text-xs font-semibold text-primary">{d.question.partLabel ? `${d.question.partLabel})` : "Question"} · {d.answer.maxScore} marks</p><Markdown className="prose-nd">{d.question.stem}</Markdown></Card>
          <Card><p className="mb-2 text-sm font-semibold">Student&apos;s answer</p><p className="whitespace-pre-wrap rounded-2xl bg-muted p-4">{text || "—"}</p></Card>
          {d.rubric && (
            <Card className="text-sm">
              <p className="mb-2 font-semibold">Rubric v{d.rubric.version}</p>
              {d.rubric.modelAnswer && <p className="whitespace-pre-wrap rounded-xl bg-secondary p-3">{d.rubric.modelAnswer}</p>}
              {d.rubric.keyPoints.length > 0 && <ul className="mt-2 list-disc pl-5">{d.rubric.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>}
              {d.rubric.criteria.length > 0 && <p className="mt-2 text-muted-foreground">{d.rubric.criteria.map((c) => `${c.name} (${c.maxScore})`).join(" · ")}</p>}
            </Card>
          )}
          {last && (
            <Card className="text-sm">
              <p className="mb-2 font-semibold">AI grade: {last.score} / {last.maxScore} · confidence {Math.round((last.confidence ?? 0) * 100)}% <span className="font-normal text-muted-foreground">({last.provider} · {last.model} · {last.promptVersion})</span></p>
              {last.criteria && <ul className="list-disc pl-5">{last.criteria.map((c, i) => <li key={i}>{c.name}: {c.score}/{c.maxScore}{c.reason ? ` — ${c.reason}` : ""}</li>)}</ul>}
              {last.feedback && <p className="mt-2 text-muted-foreground">{last.feedback}</p>}
            </Card>
          )}
        </div>
        <Card className="h-fit">
          <ReviewForm answerId={d.answer.id} max={d.answer.maxScore} current={d.answer.score} feedback={d.answer.feedback} back={`/${lang}/admin/review`} />
        </Card>
      </div>
    </>
  );
}
