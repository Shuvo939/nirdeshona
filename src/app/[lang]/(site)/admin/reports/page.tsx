import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { ReportBoard } from "@/components/admin/report-board";
import { AdminHeader, Empty, Pager } from "@/components/admin/ui";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { isLocale } from "@/lib/i18n/config";
import { listReportGroups, REPORT_STATUSES, REPORT_TYPES, reportStatusCounts, type ReportStatus, type ReportType } from "@/lib/reports";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Reports" };

const TYPE_LABEL: Record<ReportType, string> = {
  article: "Posts",
  comment: "Comments",
  lesson: "Lessons",
  course: "Courses",
  exam: "Exams",
  question: "Questions",
  document: "Documents",
  user: "Accounts",
  thread: "Community posts",
  answer: "Answers",
  tuition: "Tuition posts",
  message: "Private messages",
};

/** Everything readers have reported, grouped by what was reported. */
export default async function ReportsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/reports">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const st = sp(s, "status");
  const status: ReportStatus = (REPORT_STATUSES as readonly string[]).includes(st ?? "") ? (st as ReportStatus) : "open";
  const ty = sp(s, "type");
  const type = (REPORT_TYPES as readonly string[]).includes(ty ?? "") ? (ty as ReportType) : undefined;
  const page = pageOf(s);
  const [counts, { rows, hasMore }] = await Promise.all([reportStatusCounts(), listReportGroups({ status, type, page })]);
  const base = `/${lang}/admin/reports`;

  return (
    <>
      <AdminHeader title="Reports" text="Posts, comments, lessons and exam questions readers have reported. Most-reported first. Resolve with a short note of what was done, or dismiss when nothing is wrong." />
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {REPORT_STATUSES.map((x) => (
          <Link
            key={x}
            href={qs(base, { status: x, type })}
            className={cn("rounded-2xl border p-3 transition", status === x ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card")}
          >
            <span className="block text-xs font-semibold uppercase tracking-wide opacity-80">{x}</span>
            <span className="text-2xl font-bold tabular-nums">{counts[x]}</span>
          </Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href={qs(base, { status })} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", !type ? "bg-foreground text-background" : "border border-border bg-card")}>
          All types
        </Link>
        {REPORT_TYPES.map((x) => (
          <Link key={x} href={qs(base, { status, type: x })} className={cn("rounded-full px-3.5 py-1.5 text-sm font-medium", type === x ? "bg-foreground text-background" : "border border-border bg-card")}>
            {TYPE_LABEL[x]}
          </Link>
        ))}
      </div>
      {rows.length === 0 ? (
        <Empty>{status === "open" ? "Nothing reported — all clear." : "Nothing here."}</Empty>
      ) : (
        <ReportBoard
          status={status}
          rows={rows.map((r) => ({
            key: `${r.type}:${r.id}`,
            type: r.type,
            id: r.id,
            count: r.count,
            reasons: r.reasons,
            first: r.first.toISOString(),
            last: r.last.toISOString(),
            title: r.title,
            excerpt: r.excerpt,
            link: r.link ? (r.link.startsWith("/bn/") || r.link.startsWith("/en/") ? r.link : `/${lang}${r.link}`) : null,
            author: r.author,
            targetStatus: r.targetStatus,
            items: r.items.map((i) => ({ ...i, createdAt: i.createdAt.toISOString(), handledAt: i.handledAt?.toISOString() ?? null })),
          }))}
        />
      )}
      <Pager page={page} hasNext={hasMore} hrefFor={(p) => qs(base, { status, type, page: p })} />
    </>
  );
}
