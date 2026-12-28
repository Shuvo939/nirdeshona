import { notFound } from "next/navigation";

import { WindowAt } from "@/components/admin/admin-window";
import { SpecialDayForm } from "@/components/admin/forms/special-day-form";
import { AdminHeader, Badge, btnPrimary, Empty, Table } from "@/components/admin/ui";
import Link from "@/components/ui/link";
import { sp } from "@/lib/admin/params";
import { requireRole } from "@/lib/auth/session";
import { dhakaToday } from "@/lib/circulars/rules";
import { isLocale } from "@/lib/i18n/config";
import { listSpecialDays } from "@/lib/notices";
import { specialDayOn } from "@/lib/notices/rules";

export const metadata = { title: "Special days" };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Special days (editor+): on that Dhaka day the site shows its name and a quote above the header. */
export default async function SpecialDaysAdmin({ params, searchParams }: PageProps<"/[lang]/admin/special-days">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  await requireRole(lang, "editor");
  const s = await searchParams;
  const editId = sp(s, "edit");
  const rows = await listSpecialDays();
  const editing = editId ? rows.find((r) => r.id === editId) : undefined;
  const base = `/${lang}/admin/special-days`;
  const todayHit = specialDayOn(rows, dhakaToday());
  return (
    <>
      <AdminHeader
        title="Special days"
        text="On these days (Dhaka time) every page shows the day’s name and a quote above the header; readers can close it. Fixed days repeat every year; set a year for days whose date moves, such as Eid. Check every quote and its author before saving."
        action={
          <Link className={btnPrimary} href={`${base}?edit=new`} scroll={false}>
            + New day
          </Link>
        }
      />
      {todayHit && (
        <p className="mb-4 rounded-2xl bg-success-soft px-4 py-3 text-sm font-medium text-success">Showing today: {todayHit.titleEn || todayHit.titleBn}</p>
      )}
      {rows.length === 0 ? (
          <Empty>No special days yet.</Empty>
        ) : (
          <Table head={["Date", "Day", "Quote", ""]}>
            {rows.map((d) => (
              <tr key={d.id} className={d.id === editId ? "bg-muted/60" : "hover:bg-muted/40"}>
                <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                  {d.day} {MON[d.month - 1]}
                  <p className="text-xs text-muted-foreground">{d.year ?? "every year"}</p>
                </td>
                <td data-main className="px-4 py-3">
                  <p className="font-semibold">{d.titleBn}</p>
                  {d.titleEn && <p className="text-xs text-muted-foreground">{d.titleEn}</p>}
                </td>
                <td className="max-w-xs px-4 py-3 text-sm text-muted-foreground">
                  <p className="sm:line-clamp-2">{d.quoteBn || "—"}</p>
                  {d.quoteBy && <p className="text-xs">— {d.quoteBy}</p>}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {d.hidden && <Badge value="hidden" />}{" "}
                  <Link href={`${base}?edit=${d.id}`} scroll={false} className="text-sm font-semibold text-primary">
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </Table>
        )}
      {(editing || editId === "new") && (
        <WindowAt closeHref={base} title={editing ? `Edit “${editing.titleEn || editing.titleBn}”` : "New day"}>
          <SpecialDayForm d={editing} base={base} />
        </WindowAt>
      )}
    </>
  );
}
