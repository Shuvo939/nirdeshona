import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdminHeader, Badge, Card, Empty, input, Pager } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireStaff } from "@/lib/auth/session";
import { CHECK_STATES, checksList, checksProgress, type CheckState } from "@/lib/grading/checks-admin";
import { isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { robots: { index: false }, title: "Marking checks" };

const PER = 25;
const LABEL: Record<CheckState, string> = { none: "No checks", draft: "Draft", approved: "Approved" };
const TONE: Record<CheckState, string> = { none: "archived", draft: "review", approved: "active" };

/** Written questions and the small yes/no checks they are marked by (grade-v2): what is approved, what is left. */
export default async function ChecksPage({ params, searchParams }: PageProps<"/[lang]/admin/questions/checks">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireStaff(lang);
  const s = await searchParams;
  const state = CHECK_STATES.find((x) => x === sp(s, "state"));
  const subject = sp(s, "subject")?.slice(0, 60);
  const page = pageOf(s);
  const [progress, found] = await Promise.all([checksProgress(), checksList({ state, subject, page, per: PER })]);
  const rows = found.slice(0, PER);
  const here = `/${lang}/admin/questions/checks`;
  const sum = (k: CheckState) => progress.reduce((n, p) => n + p[k], 0);
  const total = sum("none") + sum("draft") + sum("approved");

  return (
    <>
      <AdminHeader title="Marking checks" text="Small yes/no checks for written answers. The AI only says which ones an answer meets; the marks are added by code. Approved checks alone are used." />
      <Card className="mb-4 flex flex-col gap-3">
        <p className="text-sm">
          <strong className="tabular-nums">{sum("approved")}</strong> of <strong className="tabular-nums">{total}</strong> questions approved · {sum("draft")} drafts to read · {sum("none")} without checks
        </p>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {progress.map((p) => {
            const n = p.none + p.draft + p.approved;
            return (
              <li key={p.subject ?? "-"}>
                <Link href={qs(here, { subject: p.subject ?? undefined, state })} className={cn("block rounded-2xl bg-muted/60 p-3 text-sm hover:bg-muted", subject === p.subject && "ring-2 ring-foreground")}>
                  <span className="flex justify-between gap-2 font-semibold">
                    {p.name ?? "No subject"}
                    <span className="tabular-nums text-muted-foreground">
                      {p.approved}/{n}
                    </span>
                  </span>
                  <span className="mt-2 flex h-2 overflow-hidden rounded-full bg-card" aria-hidden>
                    <span className="bg-success" style={{ width: `${(p.approved / n) * 100}%` }} />
                    <span className="bg-warning/60" style={{ width: `${(p.draft / n) * 100}%` }} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Card>
      <form method="get" className="mb-3 flex flex-wrap gap-2">
        <select name="state" defaultValue={state ?? ""} aria-label="State" className={cn(input, "w-auto")}>
          <option value="">Every state</option>
          {CHECK_STATES.map((x) => (
            <option key={x} value={x}>
              {LABEL[x]}
            </option>
          ))}
        </select>
        <select name="subject" defaultValue={subject ?? ""} aria-label="Subject" className={cn(input, "w-auto")}>
          <option value="">Every subject</option>
          {progress.map((p) => p.subject && <option key={p.subject} value={p.subject}>{p.name}</option>)}
        </select>
        <button className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Show</button>
      </form>
      {rows.length === 0 ? (
        <Empty>No written questions match.</Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`${here}/${r.id}`} className="flex items-start justify-between gap-3 rounded-2xl bg-card p-4 shadow-soft hover:shadow-hover">
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-medium">{r.stem}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {r.subject_name ?? "No subject"}, {r.type.replace("_", " ")}, {r.marks} {r.marks === 1 ? "mark" : "marks"}
                    {r.biggest > 1 ? `, biggest criterion ${r.biggest}` : ""}
                  </span>
                </span>
                <span className="shrink-0">
                  <Badge value={TONE[r.state]}>{LABEL[r.state]}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} hasNext={found.length > PER} hrefFor={(p) => qs(here, { state, subject, page: p })} />
    </>
  );
}
