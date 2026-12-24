import Link from "@/components/ui/link";
import { notFound } from "next/navigation";

import { reviewWriterApplication } from "@/app/actions/blog";
import { DecisionForm } from "@/components/admin/decision-form";
import { AdminHeader, Card, Empty } from "@/components/admin/ui";
import { requireRole } from "@/lib/auth/session";
import { writerApplicationsAdmin } from "@/lib/blog/queries";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Writers" };

const TABS = ["pending", "approved", "rejected"] as const;

/** Writer applications: approve (the member may then write blog posts) or decline with a note. */
export default async function WritersAdmin({ params, searchParams }: PageProps<"/[lang]/admin/writers">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const tab = TABS.find((t) => t === s.tab) ?? "pending";
  const rows = await writerApplicationsAdmin(tab);
  const base = `/${lang}/admin/writers`;

  return (
    <>
      <AdminHeader title="Writers" text="Members apply to write for the blog. Approved writers send each post to an editor (Blog posts → Waiting for review)." />
      <nav className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <Link key={t} href={`${base}?tab=${t}`} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold capitalize", t === tab ? "bg-foreground text-background" : "border border-border")}>
            {t}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>{tab === "pending" ? "No applications waiting." : `No ${tab} applications.`}</Empty>
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((r) => (
            <Card key={r.id} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <Link href={`/${lang}/admin/users/${r.userId}`} className="font-semibold hover:text-primary">
                    {r.name}
                  </Link>
                  <span className="ml-2 text-sm text-muted-foreground">{r.email}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Applied {formatDate(r.createdAt, "en")}
                  {r.reviewedAt ? ` · decided ${formatDate(r.reviewedAt, "en")}` : ""}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{r.about}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {r.topics.map((t) => (
                  <span key={t} className="rounded-full bg-muted px-2.5 py-0.5">
                    {t}
                  </span>
                ))}
                {r.sampleUrl && (
                  <a href={r.sampleUrl} target="_blank" rel="noreferrer nofollow" className="font-semibold text-primary hover:underline">
                    Sample writing ↗
                  </a>
                )}
              </div>
              {r.note && <p className="rounded-xl bg-muted p-3 text-sm">Note sent: {r.note}</p>}
              {tab === "pending" && (
                <DecisionForm
                  action={reviewWriterApplication}
                  hidden={{ id: r.id }}
                  noteLabel="Note to the applicant (required to decline)"
                  notePlaceholder="Welcome! / What to improve before applying again"
                  choices={[
                    { value: "approve", label: "Approve writer", tone: "primary" },
                    { value: "reject", label: "Decline", tone: "danger" },
                  ]}
                />
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
