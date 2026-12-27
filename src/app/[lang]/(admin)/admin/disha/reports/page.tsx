import Form from "next/form";
import { notFound } from "next/navigation";

import { AdminHeader, AdminTabs, Badge, btnGhost, Empty, input, Pager, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { pageOf, qs, sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { sourceName } from "@/lib/help/disha-admin";
import { AUTO_REASON, reasonName, REASONS, type ReportStatus } from "@/lib/help/report-rules";
import { reportCounts, reportGroups } from "@/lib/help/reports";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Disha reports" };

/** Answers readers reported, one line per question; harmful ones first. */
export default async function DishaReports({ params, searchParams }: PageProps<"/[lang]/admin/disha/reports">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const me = await requireRole(lang, "editor");
  const s = await searchParams;
  const status = (["new", "looking", "fixed", "rejected"] as const).find((v) => v === sp(s, "status")) ?? ("open" as const);
  const f = { status, reason: sp(s, "reason"), locale: sp(s, "locale"), source: sp(s, "source"), mine: sp(s, "mine") ? me.id : undefined, q: sp(s, "q")?.slice(0, 100), days: Number(sp(s, "days")) || undefined, page: pageOf(s) };
  const [{ rows, hasNext }, n] = await Promise.all([reportGroups(f), reportCounts()]);
  const base = `/${lang}/admin/disha/reports`;
  const keep = { reason: f.reason, locale: f.locale, source: f.source, mine: f.mine && "1", q: f.q, days: f.days ? String(f.days) : undefined };
  const tab = (v: ReportStatus | "open", label: string) => ({ href: qs(base, { ...keep, status: v === "open" ? undefined : v }), label, active: status === v });
  return (
    <>
      <AdminHeader
        title="Reports"
        text="Answers of Disha that readers reported. Fixing one tells everyone who reported that question."
        tabs={<AdminTabs label="Status" items={[tab("open", `Open (${n.open})`), tab("new", `New (${n.new})`), tab("looking", `Being looked at (${n.looking})`), tab("fixed", "Fixed"), tab("rejected", "Closed")]} />}
      />
      {n.severe > 0 && status !== "fixed" && status !== "rejected" && <p className="mb-4 rounded-2xl bg-danger-soft p-4 text-sm font-semibold text-danger">{n.severe === 1 ? "One answer was" : `${n.severe} answers were`} reported as offensive or harmful. Look at that first.</p>}
      <Form action={base} className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {status !== "open" && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={f.q} placeholder="Search" aria-label="Search" className={cn(input, "col-span-2 sm:w-56")} />
        <select name="reason" defaultValue={f.reason ?? ""} aria-label="Reason" className={cn(input, "sm:w-44")}>
          <option value="">Any reason</option>
          {[...REASONS, AUTO_REASON].map((r) => (
            <option key={r} value={r}>
              {reasonName(r)}
            </option>
          ))}
        </select>
        <select name="source" defaultValue={f.source ?? ""} aria-label="Answer from" className={cn(input, "sm:w-44")}>
          <option value="">Any source</option>
          <option value="ai">AI</option>
          <option value="learned">Learned answer</option>
          <option value="kb">Own knowledge</option>
          <option value="help">Help article</option>
          <option value="site">Site search</option>
        </select>
        <select name="locale" defaultValue={f.locale ?? ""} aria-label="Language" className={cn(input, "sm:w-36")}>
          <option value="">Both languages</option>
          <option value="bn">Bangla</option>
          <option value="en">English</option>
        </select>
        <select name="days" defaultValue={f.days ?? ""} aria-label="When" className={cn(input, "sm:w-36")}>
          <option value="">Any time</option>
          <option value="1">Last day</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
        <label className="flex items-center gap-2 px-1 text-sm">
          <input type="checkbox" name="mine" value="1" defaultChecked={!!f.mine} className="size-4" /> Mine
        </label>
        <button className={btnGhost}>Filter</button>
      </Form>
      {!rows.length ? (
        <Empty>No reports here.</Empty>
      ) : (
        <Table head={["Question", "Reports", "Reason", "Answer from", "Last", "Status"]}>
          {rows.map((r) => (
            <tr key={r.id} className={cn("hover:bg-muted/40", r.severe && "bg-danger-soft/50")}>
              <td className="max-w-md px-4 py-3">
                <Link href={`${base}/${r.id}`} className="font-semibold hover:underline">
                  {r.question || "(a photo or code only)"}
                </Link>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {r.locale.toUpperCase()}: {r.answer}
                </p>
              </td>
              <td className="px-4 py-3 tabular-nums">{r.n}</td>
              <td className="px-4 py-3">{r.reasons.map(reasonName).join(", ")}</td>
              <td className="px-4 py-3">{sourceName(r.source)}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.last, "en")}</td>
              <td className="px-4 py-3">
                <Badge value={r.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
      <Pager page={f.page} hasNext={hasNext} hrefFor={(p) => qs(base, { ...keep, status: status === "open" ? undefined : status, page: p })} />
    </>
  );
}
