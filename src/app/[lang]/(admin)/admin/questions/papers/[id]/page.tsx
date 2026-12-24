import { notFound } from "next/navigation";

import { checkPaperQuestions } from "@/app/actions/papers";
import { ReviewQueue } from "@/components/admin/review-queue";
import { AdminHeader, btnGhost, Empty, Pager } from "@/components/admin/ui";
import { Markdown } from "@/components/content/markdown";
import Link from "@/components/ui/link";
import { pageOf } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { reviewQueue } from "@/lib/exam/review-queue";
import { isLocale } from "@/lib/i18n/config";
import { getImport } from "@/lib/papers";
import { publicUrl } from "@/lib/storage/url";

export const metadata = { title: "Past papers — details" };

/** Side-by-side check of one imported paper: each extracted question next to its page. */
export default async function PaperCheck({ params, searchParams }: PageProps<"/[lang]/admin/questions/papers/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireRole(lang, "teacher");
  const found = await getImport(id);
  if (!found) notFound();
  const { imp } = found;
  const page = pageOf(await searchParams);
  const { rows, hasNext } = await reviewQueue({ importId: id, page });
  const base = `/${lang}/admin/questions`;
  const title = [imp.exam, imp.authority, imp.year, imp.paperRef].filter(Boolean).join(" · ");
  return (
    <>
      <AdminHeader
        title={`Check: ${title}`}
        text={`${found.subject} · ${imp.verified} of ${imp.made} checked. Compare every word, option and answer with the page on the right, fix what differs (click the right option, or Edit), then mark it as matching — that publishes it as a verified past-paper question.`}
        action={<Link className={btnGhost} href={`${base}/papers`}>All papers</Link>}
      />
      {rows.length === 0 ? (
        <Empty>Every question from this paper has been checked.</Empty>
      ) : (
        <ReviewQueue
          base={base}
          decideAction={checkPaperQuestions}
          approveLabel="Matches — publish"
          file={{ url: publicUrl(imp.fileKey)!, mime: imp.mime }}
          items={rows.map((r) => ({
            id: r.id,
            type: r.type,
            stem: <Markdown math>{r.stem}</Markdown>,
            explanation: r.explanation ? <Markdown math>{r.explanation}</Markdown> : null,
            difficulty: r.difficulty,
            status: r.status,
            where: r.sources[0] ?? "",
            options: r.options.map((o) => ({ text: o.text, isCorrect: o.isCorrect, matchKey: o.matchKey })),
            sources: [],
            parts: r.parts,
            reports: r.reports,
            paperPage: r.paperPage,
            ai: r.verdict ? { verdict: r.verdict, confidence: r.confidence, notes: r.notes, by: `read by ${r.model}${r.verifierModel ? ` · solved by ${r.verifierModel}` : ""}`, checks: [] } : null,
          }))}
        />
      )}
      <Pager page={page} hasNext={hasNext} hrefFor={(p) => `${base}/papers/${id}?page=${p}`} />
    </>
  );
}
