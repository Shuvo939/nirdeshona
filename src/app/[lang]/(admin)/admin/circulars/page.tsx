import { notFound } from "next/navigation";

import { AdminHeader, Badge, btnGhost, btnPrimary, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { listCircularsAdmin } from "@/lib/circulars";
import { dhakaToday, phaseOf } from "@/lib/circulars/rules";
import { formatDate, isLocale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

export const metadata = { title: "Circulars" };

const STATUSES = ["", "published", "draft", "archived"] as const;

/** Job and admission circulars (editor+): entered from the official notice, shown at /circulars. */
export default async function CircularsAdmin({ params, searchParams }: PageProps<"/[lang]/admin/circulars">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const wanted = sp(s, "status") ?? "";
  const status = (STATUSES as readonly string[]).includes(wanted) ? wanted : "";
  const rows = await listCircularsAdmin(status || null);
  const base = `/${lang}/admin/circulars`;
  const today = dhakaToday();
  const day = (d: string | null) => (d ? formatDate(d, "en") : "—");
  return (
    <>
      <AdminHeader
        title="Circulars"
        text="Job and admission circulars for /circulars. Copy the facts from the official notice, link it (or upload a copy), and set the deadline and exam date — readers who save a circular get a reminder."
        action={
          <div className="flex flex-wrap gap-2">
            <Link className={btnGhost} href={`/${lang}/circulars`}>
              Public page
            </Link>
            <Link className={btnPrimary} href={`${base}/new`}>
              + New circular
            </Link>
          </div>
        }
      />
      <nav className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((x) => (
          <Link key={x || "all"} href={x ? `${base}?status=${x}` : base} className={cn(btnGhost, status === x && "bg-foreground text-background hover:bg-foreground")}>
            {x || "All"}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <Empty>No circulars yet.</Empty>
      ) : (
        <Table head={["Circular", "Kind", "Deadline", "Exam", "Saved", "Status"]}>
          {rows.map(({ c, followers }) => (
            <tr key={c.id} className="hover:bg-muted/40">
              <td className="px-4 py-3">
                <Link href={`${base}/${c.id}`} className="font-semibold hover:text-primary">
                  {c.titleBn}
                </Link>
                <p className="text-xs text-muted-foreground">{c.organization}</p>
              </td>
              <td className="px-4 py-3">{c.kind}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {day(c.applyUntil)}
                {c.status === "published" && <p className="text-xs text-muted-foreground">{phaseOf(c, today)}</p>}
              </td>
              <td className="whitespace-nowrap px-4 py-3">{day(c.examDate)}</td>
              <td className="px-4 py-3 tabular-nums">{followers}</td>
              <td className="px-4 py-3">
                <Badge value={c.status} />
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
