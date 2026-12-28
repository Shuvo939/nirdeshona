import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Empty, Pager, Table } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { reviewQueue } from "@/lib/admin/queries";
import { requireRole } from "@/lib/auth/session";
import { formatDate, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Grading" };

export default async function ReviewQueue({ params, searchParams }: PageProps<"/[lang]/admin/review">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "teacher");
  const s = await searchParams;
  const view = sp(s, "view") === "ai" ? "graded" : "needs_review";
  const page = pageOf(s);
  const { rows, pages } = await reviewQueue(page, view);
  const base = `/${lang}/admin/review`;
  return (
    <>
      <AdminHeader
        title="Grading"
        text="Written answers to mark: answers the AI wasn't sure about, plus a spot-check list of AI-graded answers."
        tabs={
          <AdminTabs
            label="Answers"
            items={[
              { href: base, label: "Needs review", active: view === "needs_review" },
              { href: `${base}?view=ai`, label: "AI-graded (spot check)", active: view === "graded" },
            ]}
          />
        }
      />
      {rows.length === 0 ? <Empty>{view === "needs_review" ? "Nothing waiting — all answers are graded. 🎉" : "No AI-graded answers yet."}</Empty> : (
        <Table head={["Question", "Exam · Student", "AI score", "Max", "Submitted"]}>
          {rows.map((r) => (
            <tr key={r.answer.id} className="hover:bg-muted/40">
              <td className="max-w-sm px-4 py-3"><Link href={`${base}/${r.answer.id}`} className="line-clamp-2 font-medium hover:text-primary">{r.partLabel ? `${r.partLabel}) ` : ""}{r.stem.replace(/[#*_>`]/g, "").slice(0, 140)}</Link></td>
              <td className="px-4 py-3 text-xs">{r.examTitle}<br className="max-sm:hidden" /><span className="max-sm:ml-1">{r.student}</span></td>
              <td className="px-4 py-3 tabular-nums">{r.aiScore ?? "—"}{r.aiConfidence !== null && <span className="text-xs text-muted-foreground"> ({Math.round((r.aiConfidence ?? 0) * 100)}%)</span>}</td>
              <td className="px-4 py-3 tabular-nums">{r.answer.maxScore}</td>
              <td className="px-4 py-3 text-xs">{r.submittedAt ? formatDate(r.submittedAt, "en", true) : "—"}</td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={page} pages={pages} hrefFor={(p) => qs(base, { view: view === "graded" ? "ai" : undefined, page: p })} />
    </>
  );
}
